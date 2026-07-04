import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";

describe("API /api/tasks (integration)", () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  it("creates a task via POST and returns 201 with the created resource", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .send({ title: "Preparer la soutenance", priority: "high" });

    expect(res.status).toBe(201);
    expect(res.body.task).toMatchObject({
      title: "Preparer la soutenance",
      priority: "high",
      completed: false,
    });
    expect(res.body.task.id).toBeDefined();
  });

  it("returns 400 with an error payload when title is missing", async () => {
    const res = await request(app).post("/api/tasks").send({ priority: "low" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("lists created tasks through GET /api/tasks", async () => {
    await request(app).post("/api/tasks").send({ title: "Tache 1" });
    await request(app).post("/api/tasks").send({ title: "Tache 2" });

    const res = await request(app).get("/api/tasks");

    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(2);
  });

  it("filters tasks by status=completed after completing one", async () => {
    const created = await request(app).post("/api/tasks").send({ title: "A" });
    await request(app).post("/api/tasks").send({ title: "B" });

    await request(app).post(`/api/tasks/${created.body.task.id}/complete`);

    const res = await request(app).get("/api/tasks").query({ status: "completed" });

    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(1);
    expect(res.body.tasks[0].title).toBe("A");
  });

  it("returns 404 with an error payload for an unknown task id", async () => {
    const res = await request(app).get("/api/tasks/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it("returns the late-count aggregate as JSON", async () => {
    await request(app).post("/api/tasks").send({ title: "Ancienne", dueDate: "2020-01-01" });

    const res = await request(app).get("/api/tasks/stats/late-count");

    expect(res.status).toBe(200);
    expect(res.body.lateCount).toBe(1);
  });
});
