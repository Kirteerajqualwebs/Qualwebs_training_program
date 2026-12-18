import { Op } from "sequelize";
import {
  Request,
  RequestMessage,
  User,
  sequelize,
} from "../models/index.js";
import { REQUEST_STATUSES, USER_ROLES } from "../models/constants.js";

export const REQUEST_MESSAGE_MAX_LENGTH = 5000;

const uuidPattern = new RegExp(process.env.UUIDPATTERN, "i");

export function getRequestMessageRoom(requestId) {
  return `request:${requestId}`;
}

function getMessageRequestScope(user) {
  if (user.role === USER_ROLES.CLIENT) {
    return { clientId: user.id };
  }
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

export async function canJoinRequestDiscussion(user, requestId) {
  const scope = getMessageRequestScope(user);
  if (!scope || !uuidPattern.test(requestId)) return false;

  const request = await Request.findOne({
    attributes: ["id"],
    where: { id: requestId, ...scope },
  });
  return Boolean(request);
}

export async function persistRequestMessage({ requestId, user, text }) {
  const scope = getMessageRequestScope(user);
  if (!scope) return { error: "forbidden" };
  if (!uuidPattern.test(requestId)) return { error: "not_found" };
  if (
    typeof text !== "string" ||
    text.trim().length < 1 ||
    text.trim().length > REQUEST_MESSAGE_MAX_LENGTH
  ) {
    return { error: "invalid_message" };
  }

  const messageText = text.trim();
  return sequelize.transaction(async (transaction) => {
    const request = await Request.findOne({
      where: { id: requestId, ...scope },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!request) return { error: "not_found" };
    if (
      request.status === REQUEST_STATUSES.COMPLETED ||
      request.status === REQUEST_STATUSES.VOIDED
    ) {
      return { error: "already_closed" };
    }

    const savedMessage = await RequestMessage.create(
      {
        requestId: request.id,
        senderId: user.id,
        message: messageText,
      },
      { transaction },
    );
    await request.update(
      { updatedAt: savedMessage.createdAt },
      { transaction },
    );

    const message = await RequestMessage.findByPk(savedMessage.id, {
      include: [
        {
          model: User,
          as: "sender",
          attributes: ["id", "name", "role"],
        },
      ],
      transaction,
    });

    return {
      message: {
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
      },
    };
  });
}

export function publishRequestMessage(io, requestId, message) {
  io.to(getRequestMessageRoom(requestId)).emit("request_message", message);
}

