import http from "node:http";
import { config } from "./config/env.js";
import { connectDB } from "./config/db.js";
import app from "./app.js";
import mongoose from "mongoose";
import User from "./models/User.js";
import { bootstrapAdmin } from "./utils/bootstrapAdmin.js";

async function start() {
  let ready = false;
  const server = http.createServer((req, res) => {
    if (!ready) {
      res.writeHead(503, { "Content-Type": "text/plain", "Retry-After": "5" });
      res.end("The portal is starting. Please try again shortly.");
      return;
    }
    app(req, res);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(config.port, config.host, resolve);
  });
  console.log(`[server] listening on ${config.host}:${config.port} (${config.nodeEnv})`);
  for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => {
    const timer = setTimeout(() => process.exit(1), 10000);
    timer.unref();
    server.close(async () => { await mongoose.disconnect(); process.exit(0); });
  });
  await connectDB();
  if (await bootstrapAdmin(User)) console.log("[server] initial administrator created; remove bootstrap settings");
  ready = true;
}

start().catch((err) => {
  console.error("[server] failed to start:", err);
  process.exit(1);
});

