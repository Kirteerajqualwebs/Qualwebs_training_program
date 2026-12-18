import { Router } from "express";
import { USER_ROLES } from "../models/constants.js";
import {
  createAttorney,
  createClient,
  listUsers,
  updateUser,
  updateUserStatus,
} from "../controllers/users.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const usersRouter = Router();

usersRouter.use(requireAuth, requireRole(USER_ROLES.ADMIN));

usersRouter.get("/", listUsers);
usersRouter.post("/clients", createClient);
usersRouter.post("/attorneys", createAttorney);
usersRouter.patch("/:userId/status", updateUserStatus);
usersRouter.patch("/:userId", updateUser);

export default usersRouter;
