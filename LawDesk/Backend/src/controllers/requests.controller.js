import { Op, ValidationError } from "sequelize";
import {
  REQUEST_CATEGORIES,
  REQUEST_STATUSES,
  USER_ROLES,
} from "../models/constants.js";
import {
  Category,
  Request,
  RequestMessage,
  RequestStatusHistory,
  sequelize,
  User,
} from "../models/index.js";
import {
  persistRequestMessage,
  publishRequestMessage,
  REQUEST_MESSAGE_MAX_LENGTH,
} from "../services/request-messages.service.js";
import { parsePageQuery } from "../utils/list-query.js";

const uuidPattern = new RegExp(process.env.UUIDPATTERN, "i");

const requestActionStatuses = Object.freeze({
  "request-action": REQUEST_STATUSES.ACTION_REQUIRED,
  complete: REQUEST_STATUSES.COMPLETED,
  void: REQUEST_STATUSES.VOIDED,
});

const requestIncludes = [
  { model: Category, as: "category", attributes: ["id", "name"] },
  {
    model: User,
    as: "client",
    attributes: ["id", "name", "email", "phone"],
  },
  {
    model: User,
    as: "assignedAttorney",
    attributes: ["id", "name", "email"],
  },
  {
    model: User,
    as: "preferredAttorney",
    attributes: ["id", "name", "email"],
  },
];

const requestSortColumns = Object.freeze({
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  requestNumber: "requestNumber",
  title: "title",
  status: "status",
});

function parseListQuery(query) {
  if (
    ["search", "status", "category"].some(
      (key) => query[key] !== undefined && typeof query[key] !== "string",
    )
  ) return null;
  const pageQuery = parsePageQuery(query, requestSortColumns);
  if (!pageQuery) return null;

  return {
    ...pageQuery,
    search: typeof query.search === "string" ? query.search.trim().slice(0, 120) : "",
    status: typeof query.status === "string" ? query.status.trim() : "",
    category: typeof query.category === "string" ? query.category.trim() : "",
  };
}

export function getRequestScope(user) {
  if (user.role === USER_ROLES.ADMIN) return {};
  if (user.role === USER_ROLES.CLIENT) return { clientId: user.id };
  if (user.role === USER_ROLES.ATTORNEY) {
    return {
      [Op.or]: [
        { assignedAttorneyId: user.id },
        { assignedAttorneyId: null, preferredAttorneyId: user.id },
      ],
    };
  }
  return null;
}

function toPublicRequest(request) {
  return {
    id: request.id,
    requestNumber: request.requestNumber,
    title: request.title,
    description: request.description,
    status: request.status,
    category: request.category
      ? { id: request.category.id, name: request.category.name }
      : null,
    client: request.client
      ? {
          id: request.client.id,
          name: request.client.name,
          email: request.client.email,
          phone: request.client.phone,
        }
      : null,
    assignedAttorney: request.assignedAttorney
      ? {
          id: request.assignedAttorney.id,
          name: request.assignedAttorney.name,
          email: request.assignedAttorney.email,
        }
      : null,
    preferredAttorney: request.preferredAttorney
      ? {
          id: request.preferredAttorney.id,
          name: request.preferredAttorney.name,
          email: request.preferredAttorney.email,
        }
      : null,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  };
}

async function toRequestDetails(foundRequest, userRole, transaction) {
  const historyOptions = {
    where: { requestId: foundRequest.id },
    include: [
      {
        model: User,
        as: "changedBy",
        attributes: ["id", "name", "role"],
      },
    ],
    order: [["createdAt", "DESC"]],
  };
  const messageOptions = {
    where: { requestId: foundRequest.id },
    include: [
      {
        model: User,
        as: "sender",
        attributes: ["id", "name", "role"],
      },
    ],
    order: [["createdAt", "ASC"]],
  };

  if (transaction) {
    historyOptions.transaction = transaction;
    messageOptions.transaction = transaction;
  }

  const statusHistory = await RequestStatusHistory.findAll(historyOptions);
  const messages =
    userRole === USER_ROLES.ADMIN
      ? []
      : await RequestMessage.findAll(messageOptions);
  const publicRequest = toPublicRequest(foundRequest);

  publicRequest.statusHistory = statusHistory.map((entry) => ({
    previousStatus: entry.previousStatus,
    newStatus: entry.newStatus,
    message: entry.message,
    changedBy: entry.changedBy
      ? {
          id: entry.changedBy.id,
          name: entry.changedBy.name,
          role: entry.changedBy.role,
        }
      : null,
    createdAt: entry.createdAt,
  }));
  if (
    publicRequest.assignedAttorney &&
    !publicRequest.statusHistory.some(
      (entry) =>
        entry.message === `Assigned to ${publicRequest.assignedAttorney.name}`,
    )
  ) {
    publicRequest.statusHistory.unshift({
      previousStatus: foundRequest.status,
      newStatus: foundRequest.status,
      message: `Assigned to ${publicRequest.assignedAttorney.name}`,
      changedBy: null,
      createdAt: foundRequest.createdAt,
    });
  }
  publicRequest.messages = messages.map((message) => ({
    id: message.id,
    text: message.message,
    sender: message.sender
      ? {
          id: message.sender.id,
          name: message.sender.name,
          role: message.sender.role,
        }
      : null,
    createdAt: message.createdAt,
  }));

  return publicRequest;
}

export async function listRequests(request, response) {
  const filters = parseListQuery(request.query);
  if (!filters) {
    return response.status(400).json({ message: "Invalid pagination or sorting parameters." });
  }
  const where = getRequestScope(request.user);

  if (!where) {
    return response
      .status(403)
      .json({ message: "You do not have permission." });
  }

  if (filters.status && !Object.values(REQUEST_STATUSES).includes(filters.status)) {
    return response.status(400).json({ message: "Invalid request status." });
  }
  if (filters.category && !REQUEST_CATEGORIES.includes(filters.category)) {
    return response.status(400).json({ message: "Invalid request category." });
  }
  if (filters.status) where.status = filters.status;
  if (filters.category) where["$category.name$"] = filters.category;
  if (filters.search) {
    where[Op.and] = [
      ...(where[Op.and] ?? []),
      {
        [Op.or]: [
          { title: { [Op.iLike]: `%${filters.search}%` } },
          { description: { [Op.iLike]: `%${filters.search}%` } },
          { requestNumber: { [Op.eq]: /^REQ-?\d+$/i.test(filters.search) ? Number(filters.search.replace(/^REQ-/i, "")) : -1 } },
          { "$client.name$": { [Op.iLike]: `%${filters.search}%` } },
          { "$client.email$": { [Op.iLike]: `%${filters.search}%` } },
        ],
      },
    ];
  }

  const totalRecords = await Request.count({
    where,
    include: requestIncludes,
    distinct: true,
    col: "id",
  });

  const totalPages = Math.ceil(totalRecords / filters.pageSize);
  const currentPage = totalPages ? Math.min(filters.page, totalPages) : 1;
  const pageRows = await Request.findAll({
    where,
    include: requestIncludes,
    limit: filters.pageSize,
    offset: (currentPage - 1) * filters.pageSize,
    order: [[filters.sortBy, filters.sortOrder], ["id", "ASC"]],
  });
  return response.status(200).json({
    requests: pageRows.map(toPublicRequest),
    pagination: {
      currentPage,
      pageSize: filters.pageSize,
      totalRecords,
      totalPages,
    },
  });
}

export async function getRequestSummary(request, response) {
  const where = getRequestScope(request.user);
  if (!where) {
    return response.status(403).json({ message: "You do not have permission." });
  }
  const rows = await Request.findAll({
    attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
    where,
    group: ["status"],
    raw: true,
  });
  const byStatus = Object.fromEntries(rows.map(({ status, count }) => [status, Number(count)]));
  return response.status(200).json({
    totalRecords: rows.reduce((sum, row) => sum + Number(row.count), 0),
    byStatus: Object.fromEntries(Object.values(REQUEST_STATUSES).map((status) => [status, byStatus[status] ?? 0])),
  });
}

export async function getRequestOptions(_request, response) {
  const [categories, attorneys] = await Promise.all([


    Category.findAll({
      where: { isActive: true },
      attributes: ["id", "name"],
      order: [["name", "ASC"]],
    }),
    
    User.findAll({
      where: { role: USER_ROLES.ATTORNEY, isActive: true },
      attributes: ["id", "name"],
      order: [["name", "ASC"]],
    }),
  ]);

  return response.status(200).json({ categories, attorneys });
}

export async function createRequest(request, response) {
  const body = request.body ?? {};
  const allowedFields = [
    "title",
    "description",
    "categoryId",
    "assignedAttorneyId",
    "preferredAttorneyId",
  ];
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const assignedAttorneyId =
    body.assignedAttorneyId ?? body.preferredAttorneyId ?? null;
  const hasConflictingAttorneyIds =
    body.assignedAttorneyId != null &&
    body.preferredAttorneyId != null &&
    body.assignedAttorneyId !== body.preferredAttorneyId;

  if (
    Object.keys(body).some((field) => !allowedFields.includes(field)) ||
    title.length < 1 ||
    title.length > 200 ||
    description.length < 1 ||
    description.length > 10000 ||
    typeof body.categoryId !== "string" ||
    !uuidPattern.test(body.categoryId) ||
    hasConflictingAttorneyIds ||
    (assignedAttorneyId !== null &&
      (typeof assignedAttorneyId !== "string" ||
        !uuidPattern.test(assignedAttorneyId)))
  ) {
    return response.status(400).json({
      message: "Provide a title, description, category, and valid attorney.",
    });
  }

  const [category, selectedAttorney] = await Promise.all([
    Category.findOne({ where: { id: body.categoryId, isActive: true } }),
    assignedAttorneyId
      ? User.findOne({
          where: {
            id: assignedAttorneyId,
            role: USER_ROLES.ATTORNEY,
            isActive: true,
          },
        })
      : null,
  ]);

  if (!category) {
    return response.status(400).json({
      message: "Choose an active request category.",
    });
  }

  if (assignedAttorneyId && !selectedAttorney) {
    return response.status(400).json({
      message: "Choose an active attorney or select Any available.",
    });
  }

  try {
    const createdRequest = await sequelize.transaction(async (transaction) => {
      const newRequest = await Request.create(
        {
          title,
          description,
          clientId: request.user.id,
          categoryId: category.id,
          assignedAttorneyId: selectedAttorney?.id ?? null,
          status: REQUEST_STATUSES.IN_REVIEW,
        },
        { transaction },
      );

      await RequestStatusHistory.create(
        {
          requestId: newRequest.id,
          changedByUserId: request.user.id,
          previousStatus: null,
          newStatus: REQUEST_STATUSES.IN_REVIEW,
          message: null,
        },
        { transaction },
      );

      if (selectedAttorney) {
        await RequestStatusHistory.create(
          {
            requestId: newRequest.id,
            changedByUserId: request.user.id,
            previousStatus: REQUEST_STATUSES.IN_REVIEW,
            newStatus: REQUEST_STATUSES.IN_REVIEW,
            message: `Assigned to ${selectedAttorney.name}`,
          },
          { transaction },
        );
      }

      return Request.findByPk(newRequest.id, {
        include: requestIncludes,
        transaction,
      });
    });

    return response
      .status(201)
      .json({ request: toPublicRequest(createdRequest) });
  } catch (error) {
    if (error instanceof ValidationError) {
      return response.status(400).json({
        message: "The request details are invalid.",
      });
    }

    throw error;
  }
}

export async function getRequestById(request, response) {
  const where = getRequestScope(request.user);

  if (!where) {
    return response
      .status(403)
      .json({ message: "You do not have permission." });
  }

  const requestId = request.params.requestId;
  if (!uuidPattern.test(requestId)) {
    return response.status(404).json({ message: "Request not found." });
  }

  const foundRequest = await Request.findOne({
    where: { id: requestId, ...where },
    include: requestIncludes,
  });

  if (!foundRequest) {
    return response.status(404).json({ message: "Request not found." });
  }

  const publicRequest = await toRequestDetails(foundRequest, request.user.role);

  return response.status(200).json({ request: publicRequest });
}

export async function applyRequestAction(request, response) {
  if (request.user.role !== USER_ROLES.ATTORNEY) {
    return response
      .status(403)
      .json({ message: "You do not have permission." });
  }

  const requestId = request.params.requestId;
  if (!uuidPattern.test(requestId)) {
    return response.status(404).json({ message: "Request not found." });
  }

  const body = request.body ?? {};
  const action = body.action;
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const requiresMessage = action !== "void";

  if (
    Object.keys(body).some((field) => !["action", "message"].includes(field)) ||
    !Object.hasOwn(requestActionStatuses, action) ||
    (body.message != null && typeof body.message !== "string") ||
    message.length > 5000 ||
    (requiresMessage && !message)
  ) {
    return response.status(400).json({
      message: "Choose a valid action and provide its required message.",
    });
  }

  const where = getRequestScope(request.user);
  let actionResult;

  try {
    actionResult = await sequelize.transaction(async (transaction) => {
      const foundRequest = await Request.findOne({
        where: { id: requestId, ...where },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!foundRequest) return { notFound: true };
      if (
        foundRequest.status === REQUEST_STATUSES.COMPLETED ||
        foundRequest.status === REQUEST_STATUSES.VOIDED
      ) {
        return { alreadyClosed: true };
      }

      const nextStatus = requestActionStatuses[action];
      await RequestStatusHistory.create(
        {
          requestId: foundRequest.id,
          changedByUserId: request.user.id,
          previousStatus: foundRequest.status,
          newStatus: nextStatus,
          message: message || null,
        },
        { transaction },
      );

      if (message) {
        await RequestMessage.create(
          {
            requestId: foundRequest.id,
            senderId: request.user.id,
            message,
          },
          { transaction },
        );
      }

      foundRequest.status = nextStatus;
      await foundRequest.save({ transaction });

      const updatedRequest = await Request.findByPk(foundRequest.id, {
        include: requestIncludes,
        transaction,
      });

      return { request: updatedRequest };
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return response.status(400).json({
        message: "The request action is invalid.",
      });
    }

    throw error;
  }

  if (actionResult.notFound) {
    return response.status(404).json({ message: "Request not found." });
  }
  if (actionResult.alreadyClosed) {
    return response.status(409).json({
      message: "This request is already closed and cannot be changed.",
    });
  }

  const publicRequest = await toRequestDetails(
    actionResult.request,
    request.user.role,
  );
  return response.status(200).json({ request: publicRequest });
}

export async function createRequestMessage(request, response) {
  const requestId = request.params.requestId;
  
  if (
    request.user.role !== USER_ROLES.CLIENT &&
    request.user.role !== USER_ROLES.ATTORNEY
  ) {
    return response
      .status(403)
      .json({ message: "You do not have permission." });
  }
  if (!uuidPattern.test(requestId)) {
    return response.status(404).json({ message: "Request not found." });
  }

  const body = request.body ?? {};
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (
    Object.keys(body).some((field) => field !== "message") ||
    message.length < 1 ||
    message.length > REQUEST_MESSAGE_MAX_LENGTH
  ) {
    return response.status(400).json({
      message: `Provide a message between 1 and ${REQUEST_MESSAGE_MAX_LENGTH} characters.`,
    });
  }

  let result;
  try {
    result = await persistRequestMessage({
      requestId,
      user: request.user,
      text: message,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return response.status(400).json({
        message: "The message is invalid.",
      });
    }

    throw error;
  }

  if (result.error === "forbidden") {
    return response
      .status(403)
      .json({ message: "You do not have permission." });
  }
  if (result.error === "not_found") {
    return response.status(404).json({ message: "Request not found." });
  }
  if (result.error === "already_closed") {
    return response.status(409).json({
      message: "This request is closed and no longer accepts messages.",
    });
  }
  if (result.error === "invalid_message") {
    return response.status(400).json({
      message: `Provide a message between 1 and ${REQUEST_MESSAGE_MAX_LENGTH} characters.`,
    });
  }

  const io = request.app.get("io");
  if (io) publishRequestMessage(io, requestId, result.message);

  return response.status(201).json({ message: result.message });
}
