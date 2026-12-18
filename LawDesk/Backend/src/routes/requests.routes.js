import { Router } from "express";
import {
  applyRequestAction,
  createRequest,
  createRequestMessage,
  getRequestById,
  getRequestOptions,
  getRequestSummary,
  listRequests,
} from "../controllers/requests.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { USER_ROLES } from "../models/constants.js";

const requestsRouter = Router();

requestsRouter.get(
  "/options",
  requireAuth,
  requireRole(USER_ROLES.CLIENT),
  getRequestOptions,
);

requestsRouter.get("/summary", requireAuth, getRequestSummary);

requestsRouter.get("/", requireAuth, listRequests);
requestsRouter.post(
  "/",
  requireAuth,
  requireRole(USER_ROLES.CLIENT),
  createRequest,
);
requestsRouter.get("/:requestId", requireAuth, getRequestById);
requestsRouter.post(
  "/:requestId/actions",
  requireAuth,
  requireRole(USER_ROLES.ATTORNEY),
  applyRequestAction,
);
requestsRouter.post(
  "/:requestId/messages",
  requireAuth,
  createRequestMessage,
);

export default requestsRouter;
