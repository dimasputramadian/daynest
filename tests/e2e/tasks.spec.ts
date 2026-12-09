import { test, expect } from "@playwright/test";

// Phase 2 smoke + (optional) authenticated CRUD.
// Unauthenticated checks always run. Authenticated checks run only when
// E2E_USER_EMAIL / E2E_USER_PASSWORD are provided AND migration 0002 is applied.

const hasCreds = Boolean(process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD);

test.describe("public routing", () => {
  test("unauthenticated /tasks redirects to login", async ({ page }) => {
    await page.goto("/tasks");
    await expect(page).toHaveURL(/\/login(\?|$)/);
  });

  test("unauthenticated /tasks/inbox redirects to login", async ({ page }) => {
    await page.goto("/tasks/inbox");
    await expect(page).toHaveURL(/\/login(\?|$)/);
  });

  test("unauthenticated /today redirects to login", async ({ page }) => {
    await page.goto("/today");
    await expect(page).toHaveURL(/\/login(\?|$)/);
  });
});

test.describe("authenticated task management", () => {
  test.skip(!hasCreds, "Set E2E_USER_EMAIL + E2E_USER_PASSWORD and apply migration 0002.");

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(process.env.E2E_USER_EMAIL!);
    await page.getByLabel(/password/i).fill(process.env.E2E_USER_PASSWORD!);
    await page.getByRole("button", { name: /masuk|login/i }).click();
    await expect(page).not.toHaveURL(/\/login/);
  });

  test("all phase 2 views render", async ({ page }) => {
    for (const path of ["/tasks", "/tasks/inbox", "/tasks/upcoming", "/tasks/completed", "/today"]) {
      const res = await page.goto(path);
      expect(res?.ok(), `GET ${path}`).toBeTruthy();
      await expect(page).not.toHaveURL(/\/login/);
    }
    await page.goto("/tasks");
    await expect(page.getByRole("heading", { name: /Manajemen Tugas/i })).toBeVisible();
    await expect(page.getByRole("navigation", { name: /Tampilan task/i })).toBeVisible();
  });

  test("mobile task creation scrolls to the form and requires a deadline", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 650 });
    await page.goto("/tasks");
    const title = `E2E task ${Date.now()}`;
    await page.getByRole("button", { name: /Tugas baru/i }).click();
    const formHeading = page.getByRole("heading", { name: "Tugas baru" });
    await expect(formHeading).toBeFocused();
    await expect(formHeading).toBeInViewport();
    await page.getByLabel(/^Judul$/i).fill(title);
    await page.getByRole("button", { name: /Buat tugas/i }).click();
    await expect(page.getByText("Tanggal deadline wajib diisi")).toBeVisible();
    await page.getByLabel(/Tanggal deadline/i).fill("2099-12-31");
    await page.getByRole("button", { name: /Buat tugas/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 10_000 });

    // complete
    await page.getByRole("checkbox", { name: new RegExp(`Tandai "${title}" selesai`, "i") }).click();
    await expect(page.getByText(title).first()).toBeVisible();

    // open detail
    await page.getByRole("link", { name: title }).first().click();
    await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();

    // delete with confirmation
    await page.getByRole("button", { name: /Hapus task/i }).click();
    await page.getByRole("button", { name: /Ya, hapus/i }).click();
    await expect(page).toHaveURL(/\/tasks(\?.*)?$/);
  });
});
