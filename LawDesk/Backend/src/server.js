import { createServer } from "node:http";
import { Server } from "socket.io";
import app from "./app.js";
import { sequelize } from "./config/database.js";
import { env } from "./config/env.js";
import { configureRequestChat } from "./socket/request-chat.socket.js";

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: env.frontendUrl,
    credentials: true,
  },
  allowRequest: (request, callback) => {
    const origin = request.headers.origin;
    callback(null, !origin || origin === env.frontendUrl);
  },
});

app.set("io", io);
configureRequestChat(io);

async function startServer() {
  try {
    // this method check whether the sequelize connected with the configured database successfully like we postgressql so it check it with

    // way 1 for authenticate
    await sequelize.authenticate();
    console.info("PostgreSQL connection established.");

    // way 2 to authenticate
    // let res = await sequelize.query("select 3");
    // console.log("query execute successfully", res);

    httpServer.listen(env.port, () => {
      console.info(`LawDesk API listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error("Unable to start the LawDesk API:", error);
    process.exitCode = 1;
  }
}

startServer();
