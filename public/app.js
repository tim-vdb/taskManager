const form = document.getElementById("task-form");
const taskList = document.getElementById("task-list");
const formError = document.getElementById("form-error");
const lateCountBadge = document.querySelector('[data-testid="late-count-badge"]');

async function fetchTasks() {
  const res = await fetch("/api/tasks");
  const data = await res.json();
  return data.tasks;
}

async function fetchLateCount() {
  const res = await fetch("/api/tasks/stats/late-count");
  const data = await res.json();
  return data.lateCount;
}

function renderTasks(tasks) {
  taskList.innerHTML = "";
  for (const task of tasks) {
    const li = document.createElement("li");
    li.dataset.testid = "task-item";
    li.dataset.taskId = task.id;

    const label = document.createElement("span");
    label.textContent = `${task.title} [${task.priority}]`;
    label.dataset.testid = "task-title";
    if (task.completed) label.classList.add("completed");

    const completeBtn = document.createElement("button");
    completeBtn.textContent = task.completed ? "Terminee" : "Marquer terminee";
    completeBtn.disabled = task.completed;
    completeBtn.dataset.testid = "task-complete-button";
    completeBtn.addEventListener("click", async () => {
      await fetch(`/api/tasks/${task.id}/complete`, { method: "POST" });
      await refresh();
    });

    li.append(label, completeBtn);
    taskList.appendChild(li);
  }
}

async function refresh() {
  const [tasks, lateCount] = await Promise.all([fetchTasks(), fetchLateCount()]);
  renderTasks(tasks);
  lateCountBadge.textContent = `(${lateCount} en retard)`;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.hidden = true;

  const formData = new FormData(form);
  const payload = {
    title: formData.get("title"),
    priority: formData.get("priority"),
    dueDate: formData.get("dueDate") || null,
  };

  const res = await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const data = await res.json();
    formError.textContent = data.error;
    formError.hidden = false;
    return;
  }

  form.reset();
  await refresh();
});

refresh();
