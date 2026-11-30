import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";

let server;

async function startServer() {
  try {
    await connectDatabase();
    server = app.listen(env.port, () => {
      console.log(
        `[Server] SRAVORA backend running on port ${env.port} (${env.nodeEnv})`,
      );
    });
  } catch (err) {
    console.error("[Server] Failed to start:", err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[Server] ${signal} received. Closing gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  console.error("[Process] Unhandled rejection:", reason);
  shutdown("unhandledRejection");
});

startServer();
