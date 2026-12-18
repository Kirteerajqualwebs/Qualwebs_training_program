import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import authRouter from "./routes/auth.routes.js";

import requestsRouter from "./routes/requests.routes.js";
import usersRouter from "./routes/users.routes.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));

app.use("/api/auth", authRouter);
app.use("/api/requests", requestsRouter);
app.use("/api/users", usersRouter);



// if users enter any route or end point if all register routes are not matches then hit this middleware
app.use((_request, response) => {
  response.status(404).json({ message: "Route not found." });
});

// global error handler middleware
// Suppose a controller throws an error: , Or some middleware forwards an error: next(error) ,
// Express skips normal middleware and routes and looks for an error-handling middleware.
app.use((error, _request, response, _next) => {
  console.error("Unhandled request error:", error);
  response.status(500).json({ message: "Internal server error." });
});

export default app;
