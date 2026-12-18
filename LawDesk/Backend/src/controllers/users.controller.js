import { col, fn, Op, UniqueConstraintError, ValidationError } from "sequelize";
import { hashPassword } from "../auth/password.js";
import { toPublicUser } from "../auth/user-response.js";
import {
  REQUEST_CATEGORIES,
  REQUEST_STATUSES,
  USER_ROLES,
} from "../models/constants.js";
import { Request, User } from "../models/index.js";
import { parsePageQuery } from "../utils/list-query.js";

const emailPattern = new RegExp(process.env.EMAIL_PATTERN);

const uuidPattern = new RegExp(process.env.UUID_PATTERN, "i");

const manageableRoles = [USER_ROLES.CLIENT, USER_ROLES.ATTORNEY];

// helper functions
function respondToModelError(error, response) {
  if (error instanceof UniqueConstraintError) {
    return response.status(409).json({
      message: "An account with this email already exists.",
    });
  }

  if (error instanceof ValidationError) {
    return response.status(400).json({
      message: "The user details are invalid.",
    });
  }

  throw error;
}

function validEmail(email) {
  return emailPattern.test(email) && email.length <= 254;
}

function validPassword(password) {
  if (typeof password !== "string") return false;
  const length = Buffer.byteLength(password, "utf8");
  return length >= 8 && length <= 72;
}

async function createManagedUser(request, response, role) {
  const body = request.body ?? {};

  //  ?? -> if the left hand size value is null and undefined then it use the right hand side value

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const temporaryPassword = body.temporaryPassword;
  const isActive = body.isActive === undefined ? true : body.isActive;
  const company =
    typeof body.company === "string" ? body.company.trim() : body.company;
  const practiceArea =
    typeof body.practiceArea === "string"
      ? body.practiceArea.trim()
      : body.practiceArea;

  // if (
  //   name.length < 1 ||
  //   name.length > 120 ||
  //   !validEmail(email) ||
  //   !/^[6-9]\d{9}$/.test(phone) ||
  //   !validPassword(temporaryPassword) ||
  //   typeof isActive !== "boolean" ||
  //   (role === USER_ROLES.CLIENT &&
  //     company !== undefined &&
  //     company !== null &&
  //     (typeof company !== "string" || company.length > 160)) ||
  //   (role === USER_ROLES.ATTORNEY &&
  //     practiceArea !== undefined &&
  //     practiceArea !== null &&
  //     !REQUEST_CATEGORIES.includes(practiceArea))
  // ) {
  //   return response.status(400).json({
  //     message:
  //       "Provide valid user details and a password between 8 and 72 bytes.",
  //   });
  // }

  if (typeof name !== "string" || name.trim().length < 1) {
    return response.status(400).json({
      message: "Name is required.",
      field: "name",
    });
  }

  if (name.trim().length > 120) {
    return response.status(400).json({
      message: "Name must not exceed 120 characters.",
      field: "name",
    });
  }

  if (typeof email !== "string" || !validEmail(email.trim())) {
    return response.status(400).json({
      message: "Enter a valid email address.",
      field: "email",
    });
  }

  if (typeof phone !== "string" || !/^[6-9]\d{9}$/.test(phone.trim())) {
    return response.status(400).json({
      message: "Enter a valid 10-digit Indian mobile number.",
      field: "phone",
    });
  }

  if (!validPassword(temporaryPassword)) {
    return response.status(400).json({
      message:
        "Password must be at least 8 characters long and must not exceed 72 bytes.",
      field: "temporaryPassword",
    });
  }

  if (typeof isActive !== "boolean") {
    return response.status(400).json({
      message: "isActive must be a boolean value.",
      field: "isActive",
    });
  }

  if (!Object.values(USER_ROLES).includes(role)) {
    return response.status(400).json({
      message: "Select a valid user role.",
      field: "role",
    });
  }

  if (
    role === USER_ROLES.CLIENT &&
    company !== undefined &&
    company !== null &&
    (typeof company !== "string" || company.trim().length > 160)
  ) {
    return response.status(400).json({
      message: "Company must not exceed 160 characters.",
      field: "company",
    });
  }

  if (
    role === USER_ROLES.ATTORNEY &&
    practiceArea !== undefined &&
    practiceArea !== null &&
    !REQUEST_CATEGORIES.includes(practiceArea)
  ) {
    return response.status(400).json({
      message: "Select a valid practice area.",
      field: "practiceArea",
    });
  }
  const passwordHash = await hashPassword(temporaryPassword);
  const userData = {
    name,
    email,
    passwordHash,
    role,
    isActive,
    phone,
    company: role === USER_ROLES.CLIENT ? company || null : null,
    practiceArea: role === USER_ROLES.ATTORNEY ? practiceArea || null : null,
  };
  try {
    const user = await User.create(userData);
    return response.status(201).json({ user: toPublicUser(user) });
  } catch (error) {
    return respondToModelError(error, response);
  }
}

async function findManageableUser(userId) {
  if (!uuidPattern.test(userId)) return null;

  const user = await User.findByPk(userId);
  return user && manageableRoles.includes(user.role) ? user : null;
}

//  controllers
export async function listUsers(_request, response) {
  const query = _request.query;
  const sortColumns = Object.freeze({ createdAt: "createdAt", name: "name", email: "email" });
  const pagination = parsePageQuery(query, sortColumns);
  const role = typeof query.role === "string" ? query.role.trim() : "";
  const sortBy = pagination?.sortBy;
  const sortOrder = pagination?.sortOrder;
  const page = pagination?.page;
  const pageSize = pagination?.pageSize;
  const search = typeof query.search === "string" ? query.search.trim().slice(0, 120) : "";
  if (
    !pagination ||
    (query.role !== undefined && typeof query.role !== "string") ||
    (query.search !== undefined && typeof query.search !== "string") ||
    (role && !manageableRoles.includes(role))
  ) {
    return response.status(400).json({ message: "Invalid pagination, role, or sorting parameters." });
  }

  const where = { role: role || manageableRoles };
  if (query.isActive !== undefined && query.isActive !== "") {
    if (
      typeof query.isActive !== "string" ||
      !["true", "false"].includes(query.isActive.toLowerCase())
    ) {
      return response.status(400).json({ message: "isActive must be true or false." });
    }
    where.isActive = String(query.isActive).toLowerCase() === "true";
  }
  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const [totalRecords, roleCounts] = await Promise.all([
    User.count({ where }),
    User.findAll({
      attributes: ["role", [fn("COUNT", col("id")), "count"]],
      where: { role: manageableRoles },
      group: ["role"],
      raw: true,
    }),
  ]);
  const totalPages = Math.ceil(totalRecords / pageSize);
  const currentPage = totalPages ? Math.min(page, totalPages) : 1;
  const pageUsers = await User.findAll({
    where,
    limit: pageSize,
    offset: (currentPage - 1) * pageSize,
    order: [[sortBy, sortOrder], ["id", "ASC"]],
  });
  const userIds = pageUsers.map((user) => user.id);
  const includesClients = pageUsers.some((user) => user.role === USER_ROLES.CLIENT);
  const includesAttorneys = pageUsers.some((user) => user.role === USER_ROLES.ATTORNEY);
  const [clientRequestCounts, attorneyCaseloadCounts] = userIds.length
    ? await Promise.all([
        includesClients
          ? Request.findAll({
              attributes: ["clientId", [fn("COUNT", col("id")), "count"]],
              where: { clientId: userIds },
              group: ["clientId"],
              raw: true,
            })
          : Promise.resolve([]),
        includesAttorneys
          ? Request.findAll({
              attributes: ["assignedAttorneyId", [fn("COUNT", col("id")), "count"]],
              where: {
                assignedAttorneyId: userIds,
                status: [REQUEST_STATUSES.IN_REVIEW, REQUEST_STATUSES.ACTION_REQUIRED],
              },
              group: ["assignedAttorneyId"],
              raw: true,
            })
          : Promise.resolve([]),
      ])
    : [[], []];
  const totalRequestsByClient = new Map(
    clientRequestCounts.map((row) => [row.clientId, Number(row.count) || 0]),
  );
  const activeCaseloadByAttorney = new Map(
    attorneyCaseloadCounts.map((row) => [row.assignedAttorneyId, Number(row.count) || 0]),
  );
  return response.status(200).json({
    users: pageUsers.map((user) => ({
      ...toPublicUser(user),
      ...(user.role === USER_ROLES.ATTORNEY
        ? { activeCaseload: activeCaseloadByAttorney.get(user.id) ?? 0 }
        : { totalRequests: totalRequestsByClient.get(user.id) ?? 0 }),
    })),
    pagination: {
      currentPage,
      pageSize,
      totalRecords,
      totalPages,
    },
    roleCounts: Object.fromEntries(
      roleCounts.map(({ role: userRole, count }) => [userRole, Number(count)]),
    ),
  });
}

export function createClient(request, response) {
  return createManagedUser(request, response, USER_ROLES.CLIENT);
}

export function createAttorney(request, response) {
  return createManagedUser(request, response, USER_ROLES.ATTORNEY);
}

export async function updateUser(request, response) {
  const user = await findManageableUser(request.params.userId);

  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  const body = request.body ?? {};
  const editableFields = [
    "name",
    "email",
    "phone",
    "isActive",
    user.role === USER_ROLES.CLIENT ? "company" : "practiceArea",
  ];
  const fields = Object.keys(body);

  if (
    fields.length === 0 ||
    fields.some((field) => !editableFields.includes(field))
  ) {
    return response.status(400).json({
      message: "Provide at least one supported field to update.",
    });
  }

  const changes = {};

  if (Object.hasOwn(body, "isActive")) {
    if (typeof body.isActive !== "boolean") {
      return response
        .status(400)
        .json({ message: "isActive must be a boolean value." });
    }
    changes.isActive = body.isActive;
  }

  if (Object.hasOwn(body, "name")) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 1 || name.length > 120) {
      return response.status(400).json({ message: "Enter a valid name." });
    }
    changes.name = name;
  }

  if (Object.hasOwn(body, "email")) {
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!validEmail(email)) {
      return response.status(400).json({ message: "Enter a valid email." });
    }
    changes.email = email;
  }

  if (Object.hasOwn(body, "phone")) {
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    // Must contain exactly 10 digits
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return response.status(400).json({
        message: "Enter a valid 10-digit Indian mobile number.",
      });
    }

    changes.phone = phone;
  }

  if (user.role === USER_ROLES.CLIENT && Object.hasOwn(body, "company")) {
    const company =
      typeof body.company === "string" ? body.company.trim() : body.company;
    if (
      company !== null &&
      (typeof company !== "string" || company.length > 160)
    ) {
      return response.status(400).json({ message: "Enter a valid company." });
    }
    changes.company = company || null;
  }

  if (
    user.role === USER_ROLES.ATTORNEY &&
    Object.hasOwn(body, "practiceArea")
  ) {
    const practiceArea =
      typeof body.practiceArea === "string"
        ? body.practiceArea.trim()
        : body.practiceArea;
    if (practiceArea !== null && !REQUEST_CATEGORIES.includes(practiceArea)) {
      return response
        .status(400)
        .json({ message: "Choose a valid practice area." });
    }
    changes.practiceArea = practiceArea || null;
  }

  try {
    await user.update(changes);
    return response.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    return respondToModelError(error, response);
  }
}

export async function updateUserStatus(request, response) {
  const body = request.body ?? {};

  if (typeof body.isActive !== "boolean" || Object.keys(body).length !== 1) {
    return response
      .status(400)
      .json({ message: "Provide an isActive boolean." });
  }

  const user = await findManageableUser(request.params.userId);

  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  user.isActive = body.isActive;
  await user.save();

  return response.status(200).json({ user: toPublicUser(user) });
}
