import { describe, it, expect, beforeEach } from "vitest";
import { TaskService } from "../../src/domain/taskService.js";
import { ValidationError, NotFoundError } from "../../src/domain/errors.js";

describe("TaskService - creation (cycle 1)", () => {
  let service;

  beforeEach(() => {
    service = new TaskService();
  });

  it("creates a valid task with a title (cas nominal)", () => {
    const task = service.createTask({ title: "Ecrire le rapport QA" });

    expect(task.id).toBeDefined();
    expect(task.title).toBe("Ecrire le rapport QA");
    expect(task.completed).toBe(false);
    expect(task.priority).toBe("medium");
  });

  it("rejects a task without a title (cas d'erreur)", () => {
    expect(() => service.createTask({ title: "" })).toThrow(ValidationError);
  });

  it("rejects a task with a title made only of spaces (cas limite)", () => {
    expect(() => service.createTask({ title: "   " })).toThrow(ValidationError);
  });
});

describe("TaskService - priority (cycle 2)", () => {
  let service;

  beforeEach(() => {
    service = new TaskService();
  });

  it("accepts a task with an allowed priority (cas nominal)", () => {
    const task = service.createTask({ title: "Tache", priority: "high" });
    expect(task.priority).toBe("high");
  });

  it("rejects a task with an invalid priority (cas d'erreur)", () => {
    expect(() => service.createTask({ title: "Tache", priority: "urgent-max" })).toThrow(
      ValidationError
    );
  });
});

describe("TaskService - retard (cycle 3)", () => {
  let service;

  beforeEach(() => {
    service = new TaskService();
  });

  it("marks a task with a past due date as late (cas nominal)", () => {
    const task = service.createTask({
      title: "Tache en retard",
      dueDate: "2020-01-01",
    });

    expect(service.isLate(task)).toBe(true);
  });

  it("does not mark a task with a future due date as late (cas limite)", () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);

    const task = service.createTask({
      title: "Tache future",
      dueDate: future.toISOString(),
    });

    expect(service.isLate(task)).toBe(false);
  });

  it("never marks a completed task as late even if overdue (règle métier)", () => {
    const task = service.createTask({
      title: "Tache terminee en retard",
      dueDate: "2020-01-01",
    });

    const completed = service.completeTask(task.id);

    expect(service.isLate(completed)).toBe(false);
  });

  it("counts the number of late tasks", () => {
    service.createTask({ title: "A", dueDate: "2020-01-01" });
    service.createTask({ title: "B", dueDate: "2020-01-01" });
    service.createTask({ title: "C" });

    expect(service.countLateTasks()).toBe(2);
  });
});

describe("TaskService - update & filter", () => {
  let service;

  beforeEach(() => {
    service = new TaskService();
  });

  it("updates the title and priority of an existing task", () => {
    const task = service.createTask({ title: "Ancien titre" });
    const updated = service.updateTask(task.id, { title: "Nouveau titre", priority: "low" });

    expect(updated.title).toBe("Nouveau titre");
    expect(updated.priority).toBe("low");
  });

  it("throws NotFoundError when updating an unknown task", () => {
    expect(() => service.updateTask("unknown-id", { title: "x" })).toThrow(NotFoundError);
  });

  it("filters tasks by completed status", () => {
    const a = service.createTask({ title: "A" });
    service.createTask({ title: "B" });
    service.completeTask(a.id);

    const completed = service.listTasks({ status: "completed" });
    const pending = service.listTasks({ status: "pending" });

    expect(completed).toHaveLength(1);
    expect(pending).toHaveLength(1);
  });
});
