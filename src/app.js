import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TaskService } from "./domain/taskService.js";
import { createTaskRouter, errorHandler } from "./routes/tasks.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ taskService = new TaskService() } = {}) {
  const app = express();

  app.use(express.json());
  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));
  app.use("/api/tasks", createTaskRouter(taskService));

  app.use(errorHandler);

  return app;
}
