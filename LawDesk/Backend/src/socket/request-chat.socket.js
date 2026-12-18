import cookieParser from "cookie-parser";
import { User } from "../models/index.js";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../auth/session.js";
import { USER_ROLES } from "../models/constants.js";
import {
  canJoinRequestDiscussion,
  getRequestMessageRoom,
  persistRequestMessage,
  publishRequestMessage,
  REQUEST_MESSAGE_MAX_LENGTH,
} from "../services/request-messages.service.js";

function acknowledge(callback, result) {
  if (typeof callback === "function") callback(result);
}

export function configureRequestChat(io) {
  io.engine.use(cookieParser());  // this is the socket.io built in middle ware for make available cookies to read like  express application

  io.use(async (socket, next) => {
    try {
      const token = socket.request.cookies?.[SESSION_COOKIE_NAME];
      const session = token ? verifySessionToken(token) : null;
      if (!session || typeof session.sub !== "string") {
        return next(new Error("Authentication required."));
      }

      const user = await User.findByPk(session.sub);
      if (!user || !user.isActive) {
        return next(new Error("Authentication required."));
      }

      socket.data.user = { id: user.id, role: user.role };
      return next();
    } catch (error) {
      return next(error);
    }
  });

  io.on("connection", (socket) => {
    socket.on("join_request", async (payload, callback) => {
      try {
        const requestId = payload?.requestId;
        const user = await User.findByPk(socket.data.user.id);
        if (!user || !user.isActive) {
          return acknowledge(callback, {
            ok: false,
            error: "Authentication required.",
          });
        }

        const canJoin =
          typeof requestId === "string" &&
          (user.role === USER_ROLES.CLIENT ||
            user.role === USER_ROLES.ATTORNEY) &&
          (await canJoinRequestDiscussion(user, requestId));
        if (!canJoin) {
          return acknowledge(callback, {
            ok: false,
            error: "This discussion is not available for your account.",
          });
        }

        await socket.join(getRequestMessageRoom(requestId));
        return acknowledge(callback, { ok: true });
      } catch (error) {
        console.error("Unable to join request discussion:", error);
        return acknowledge(callback, {
          ok: false,
          error: "Unable to join this discussion.",
        });
      }
    });

    socket.on("send_request_message", async (payload, callback) => {
      try {
        const requestId = payload?.requestId;
        const text = payload?.message;
        if (
          !payload ||
          Object.keys(payload).some(
            (field) => !["requestId", "message"].includes(field),
          ) ||
          typeof requestId !== "string" ||
          typeof text !== "string" ||
          text.trim().length < 1 ||
          text.trim().length > REQUEST_MESSAGE_MAX_LENGTH
        ) {
          return acknowledge(callback, {
            ok: false,
            error: `Provide a message between 1 and ${REQUEST_MESSAGE_MAX_LENGTH} characters.`,
          });
        }

        const room = getRequestMessageRoom(requestId);
        if (!socket.rooms.has(room)) {
          return acknowledge(callback, {
            ok: false,
            error: "Join this request discussion before sending a message.",
          });
        }

        const user = await User.findByPk(socket.data.user.id);
        if (!user || !user.isActive) {
          return acknowledge(callback, {
            ok: false,
            error: "Authentication required.",
          });
        }

        const result = await persistRequestMessage({ requestId, user, text });
        if (result.error) {
          const errors = {
            forbidden: "You do not have permission.",
            not_found: "Request not found.",
            already_closed:
              "This request is closed and no longer accepts messages.",
            invalid_message: `Provide a message between 1 and ${REQUEST_MESSAGE_MAX_LENGTH} characters.`,
          };
          return acknowledge(callback, {
            ok: false,
            error: errors[result.error],
          });
        }

        publishRequestMessage(io, requestId, result.message);
        return acknowledge(callback, { ok: true, message: result.message });
      } catch (error) {
        console.error("Unable to send request message over Socket.IO:", error);
        return acknowledge(callback, {
          ok: false,
          error: "Unable to send your message.",
        });
      }
    });
  });

  io.engine.on("connection_error", (error) => {
    console.warn("Socket.IO connection rejected:", error.message);
  });
}
