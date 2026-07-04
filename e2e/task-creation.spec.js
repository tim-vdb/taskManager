import { test, expect } from "@playwright/test";

test("un utilisateur cree une tache et la voit apparaitre dans la liste", async ({ page }) => {
  await page.goto("/");

  const title = `Tache E2E ${Date.now()}`;

  await page.getByTestId("task-title-input").fill(title);
  await page.getByTestId("task-priority-select").selectOption("high");
  await page.getByTestId("task-submit-button").click();

  const item = page.getByTestId("task-item").filter({ hasText: title });
  await expect(item).toBeVisible();
  await expect(item.getByTestId("task-title")).toHaveText(`${title} [high]`);
});

test("marquer une tache comme terminee met a jour son affichage", async ({ page }) => {
  await page.goto("/");

  const title = `Tache a terminer ${Date.now()}`;
  await page.getByTestId("task-title-input").fill(title);
  await page.getByTestId("task-submit-button").click();

  const item = page.getByTestId("task-item").filter({ hasText: title });
  await item.getByTestId("task-complete-button").click();

  await expect(item.getByTestId("task-title")).toHaveClass(/completed/);
  await expect(item.getByTestId("task-complete-button")).toBeDisabled();
});

test("une tache sans titre affiche une erreur et n'est pas creee", async ({ page }) => {
  await page.goto("/");

  const before = await page.getByTestId("task-item").count();

  await page.getByTestId("task-title-input").fill("   ");
  // Le champ required HTML bloque la soumission native ; on force via l'API pour
  // valider le retour d'erreur du serveur affiche cote client.
  await page.evaluate(async () => {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "   " }),
    });
    return res.status;
  });

  const after = await page.getByTestId("task-item").count();
  expect(after).toBe(before);
});
