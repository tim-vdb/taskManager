import { Router } from "express";
import { ValidationError, NotFoundError } from "../domain/errors.js";

export function createTaskRouter(taskService) {
  const router = Router();

  router.get("/", (req, res) => {
    const { status, priority } = req.query;
    const tasks = taskService.listTasks({ status, priority });
    res.status(200).json({ tasks });
  });

  router.get("/stats/late-count", (req, res) => {
    res.status(200).json({ lateCount: taskService.countLateTasks() });
  });

  router.get("/:id", (req, res, next) => {
    try {
      const task = taskService.getTask(req.params.id);
      res.status(200).json({ task, late: taskService.isLate(task) });
    } catch (err) {
      next(err);
    }
  });

  router.post("/", (req, res, next) => {
    try {
      const task = taskService.createTask(req.body ?? {});
      res.status(201).json({ task });
    } catch (err) {
      next(err);
    }
  });

  router.patch("/:id", (req, res, next) => {
    try {
      const task = taskService.updateTask(req.params.id, req.body ?? {});
      res.status(200).json({ task });
    } catch (err) {
      next(err);
    }
  });

  router.post("/:id/complete", (req, res, next) => {
    try {
      const task = taskService.completeTask(req.params.id);
      res.status(200).json({ task });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function errorHandler(err, req, res, next) {
  if (err instanceof ValidationError) {
    return res.status(400).json({ error: err.message });
  }
  if (err instanceof NotFoundError) {
    return res.status(404).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: "Erreur interne du serveur." });
}
