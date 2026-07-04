import { randomUUID } from "node:crypto";
import { ValidationError, NotFoundError } from "./errors.js";

const ALLOWED_PRIORITIES = ["low", "medium", "high"];

export class TaskService {
  constructor() {
    this.tasks = new Map();
  }

  createTask({ title, description = "", priority = "medium", dueDate = null }) {
    this._validateTitle(title);
    this._validatePriority(priority);

    const task = {
      id: randomUUID(),
      title: title.trim(),
      description,
      priority,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    this.tasks.set(task.id, task);
    return task;
  }

  updateTask(id, updates) {
    const task = this._getOrThrow(id);

    if (updates.title !== undefined) {
      this._validateTitle(updates.title);
      task.title = updates.title.trim();
    }
    if (updates.priority !== undefined) {
      this._validatePriority(updates.priority);
      task.priority = updates.priority;
    }
    if (updates.description !== undefined) {
      task.description = updates.description;
    }
    if (updates.dueDate !== undefined) {
      task.dueDate = updates.dueDate;
    }

    return task;
  }

  completeTask(id) {
    const task = this._getOrThrow(id);
    task.completed = true;
    return task;
  }

  getTask(id) {
    return this._getOrThrow(id);
  }

  listTasks({ status, priority } = {}) {
    let result = [...this.tasks.values()];

    if (status === "completed") {
      result = result.filter((t) => t.completed);
    } else if (status === "pending") {
      result = result.filter((t) => !t.completed);
    }

    if (priority) {
      result = result.filter((t) => t.priority === priority);
    }

    return result;
  }

  isLate(task, now = new Date()) {
    if (task.completed || !task.dueDate) return false;
    return new Date(task.dueDate).getTime() < now.getTime();
  }

  countLateTasks(now = new Date()) {
    return [...this.tasks.values()].filter((t) => this.isLate(t, now)).length;
  }

  _validateTitle(title) {
    if (!title || typeof title !== "string" || title.trim().length === 0) {
      throw new ValidationError("Le titre de la tache est obligatoire.");
    }
  }

  _validatePriority(priority) {
    if (!ALLOWED_PRIORITIES.includes(priority)) {
      throw new ValidationError(
        `Priorite invalide: "${priority}". Valeurs autorisees: ${ALLOWED_PRIORITIES.join(", ")}.`
      );
    }
  }

  _getOrThrow(id) {
    const task = this.tasks.get(id);
    if (!task) {
      throw new NotFoundError(`Tache introuvable: ${id}`);
    }
    return task;
  }
}

export { ALLOWED_PRIORITIES };
