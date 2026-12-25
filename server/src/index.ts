import { buildApp } from "./app";
import { config } from "./config";
import { prisma } from "./db";

const app = buildApp();

const server = app.listen(config.port, () => {
  console.log(`MediTrack API listening on http://localhost:${config.port} (${config.env})`);
});

async function shutdown() {
  console.log("Shutting down...");
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
