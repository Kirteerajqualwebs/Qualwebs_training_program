import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  currentUser,
  login,
  logout,
} from "../controllers/auth.controller.js";

const authRouter = Router();

authRouter.post("/login", login);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, currentUser);

export default authRouter;
