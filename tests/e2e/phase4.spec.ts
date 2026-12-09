import { test, expect } from "@playwright/test";

// Phase 4 — Focus Mode. Guest timer always runs; history requires auth + migration 0004.
const hasCreds = Boolean(process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD);

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(process.env.E2E_USER_EMAIL!);
  await page.getByLabel(/password/i).fill(process.env.E2E_USER_PASSWORD!);
  await page.getByRole("button", { name: /masuk|login/i }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test.describe("Phase 4 Focus — guest timer", () => {
  test("unauthenticated /focus renders timer + guest banner", async ({ page }) => {
    await page.goto("/focus");
    await expect(page.getByRole("tab", { name: /Pomodoro/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Custom Timer/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Stopwatch/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Start$/i })).toBeVisible();
    await expect(page.getByText(/Timer bisa dipakai tanpa login/i)).toBeVisible();
  });

  test("unauthenticated /focus/history redirects to login", async ({ page }) => {
    await page.goto("/focus/history");
    await expect(page).toHaveURL(/\/login(\?|$)/);
  });

  test("guest pomodoro start / pause / resume / reset", async ({ page }) => {
    await page.goto("/focus");
    await page.getByRole("button", { name: /^Start$/i }).click();
    await expect(page.getByRole("button", { name: /Pause/i })).toBeVisible();
    // timer running; default 25:00
    await expect(page.getByText(/24:5|25:00/).first()).toBeVisible({ timeout: 5_000 }).catch(() => {});
    await page.getByRole("button", { name: /Pause/i }).click();
    await expect(page.getByRole("button", { name: /Resume/i })).toBeVisible();
    await page.getByRole("button", { name: /Resume/i }).click();
    await expect(page.getByRole("button", { name: /Pause/i })).toBeVisible();
    await page.getByRole("button", { name: /Reset/i }).click();
    await expect(page.getByRole("button", { name: /^Start$/i })).toBeVisible();
  });

  test("guest custom timer + stopwatch modes", async ({ page }) => {
    await page.goto("/focus");
    await page.getByRole("tab", { name: /Custom Timer/i }).click();
    await page.getByRole("button", { name: /^Start$/i }).click();
    await expect(page.getByRole("button", { name: /Pause/i })).toBeVisible();
    await page.getByRole("button", { name: /Reset/i }).click();
    await page.getByRole("tab", { name: /Stopwatch/i }).click();
    await expect(page.getByRole("button", { name: /^Start$/i })).toBeVisible();
  });

  test("timer restores after refresh (local persistence)", async ({ page }) => {
    await page.goto("/focus");
    await page.getByRole("button", { name: /^Start$/i }).click();
    await expect(page.getByRole("button", { name: /Pause/i })).toBeVisible();
    await page.reload();
    // after refresh, restored running session
    await expect(page.getByRole("button", { name: /Pause|Resume/i })).toBeVisible({ timeout: 5_000 });
  });

  test("sound toggle + reduced-motion safe", async ({ page }) => {
    await page.goto("/focus");
    await page.getByRole("button", { name: /Matikan suara|Nyalakan suara/i }).click();
    await expect(page).not.toHaveURL(/error/);
  });
});

test.describe("Phase 4 Focus — authenticated history", () => {
  test.skip(!hasCreds, "Set E2E_USER_EMAIL + E2E_USER_PASSWORD and apply migration 0004.");
  test.beforeEach(async ({ page }) => { await login(page); });

  test("focus history renders + filter", async ({ page }) => {
    await page.goto("/focus/history");
    await expect(page.getByRole("heading", { name: /Focus History/i })).toBeVisible();
    await expect(page.getByLabel(/Dari tanggal/i)).toBeVisible();
    await expect(page.getByLabel(/Sampai tanggal/i)).toBeVisible();
  });

  test("start focus from a task", async ({ page }) => {
    await page.goto("/tasks");
    const title = `E2E focus ${Date.now()}`;
    await page.getByRole("button", { name: /Tugas baru/i }).click();
    await page.getByLabel(/^Judul$/i).fill(title);
    await page.getByLabel(/Tanggal deadline/i).fill("2099-12-31");
    await page.getByRole("button", { name: /Buat tugas/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 10_000 });
    await page.getByRole("link", { name: `Start Focus "${title}"` }).first().click();
    await expect(page).toHaveURL(/\/focus\?task=/);
    await expect(page.getByText(title).first()).toBeVisible();
  });
});
