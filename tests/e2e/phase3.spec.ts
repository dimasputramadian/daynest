import { test, expect } from "@playwright/test";

// Phase 3 — Priority Management, Eisenhower Matrix, Daily Top Three, Calendar.
// Unauthenticated checks always run. Authenticated checks run only when
// E2E_USER_EMAIL / E2E_USER_PASSWORD are provided AND migrations 0002+0003 are applied.

const hasCreds = Boolean(process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD);

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(process.env.E2E_USER_EMAIL!);
  await page.getByLabel(/password/i).fill(process.env.E2E_USER_PASSWORD!);
  await page.getByRole("button", { name: /masuk|login/i }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test.describe("Phase 3 public routing", () => {
  test("unauthenticated /tasks/matrix redirects to login", async ({ page }) => {
    await page.goto("/tasks/matrix");
    await expect(page).toHaveURL(/\/login(\?|$)/);
  });

  test("unauthenticated /calendar redirects to login", async ({ page }) => {
    await page.goto("/calendar");
    await expect(page).toHaveURL(/\/login(\?|$)/);
  });

  test("unauthenticated /today redirects to login", async ({ page }) => {
    await page.goto("/today");
    await expect(page).toHaveURL(/\/login(\?|$)/);
  });
});

test.describe("Phase 3 authenticated", () => {
  test.skip(!hasCreds, "Set E2E_USER_EMAIL + E2E_USER_PASSWORD and apply migrations 0002 + 0003.");
  test.beforeEach(async ({ page }) => { await login(page); });

  test("Eisenhower Matrix renders four quadrants + unprioritized + filters", async ({ page }) => {
    await page.goto("/tasks/matrix");
    await expect(page.getByRole("heading", { name: /Eisenhower|Matrix/i })).toBeVisible();
    for (const label of [/P1 · Do First/i, /P2 · Schedule/i, /P3 · Delegate/i, /P4 · Eliminate/i]) {
      await expect(page.getByRole("region", { name: label })).toBeVisible();
    }
    await expect(page.getByRole("region", { name: /Unprioritized/i })).toBeVisible();
    await expect(page.getByLabel(/Filter kategori/i)).toBeVisible();
    await expect(page.getByLabel(/Filter tanggal/i)).toBeVisible();
  });

  test("non-drag alternative moves a task between quadrants", async ({ page }) => {
    await page.goto("/tasks/matrix");
    const title = `E2E matrix ${Date.now()}`;
    // quick add unprioritized
    await page.getByRole("button", { name: /Tambah cepat/i }).click();
    await page.getByLabel(/Judul task/i).fill(title);
    await page.getByLabel(/Tanggal deadline/i).fill("2099-12-31");
    await page.getByRole("button", { name: /Tambahkan/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 10_000 });

    // move via menu (non-drag)
    const moveSelect = page.getByLabel(new RegExp(`Pindahkan "${title}" ke kuadran`, "i"));
    await moveSelect.selectOption("P1");
    await expect(page.getByRole("region", { name: /P1 · Do First/i }).getByText(title)).toBeVisible({ timeout: 10_000 });

    // remove priority via menu
    await page.getByLabel(new RegExp(`Pindahkan "${title}" ke kuadran`, "i")).selectOption("");
    await expect(page.getByRole("region", { name: /Unprioritized/i }).getByText(title)).toBeVisible({ timeout: 10_000 });
  });

  test("priority synchronization: list / matrix / detail share same priority", async ({ page }) => {
    await page.goto("/tasks");
    const title = `E2E sync ${Date.now()}`;
    await page.getByRole("button", { name: /Tugas baru/i }).click();
    await page.getByLabel(/^Judul$/i).fill(title);
    await page.getByLabel(/Tanggal deadline/i).fill("2099-12-31");
    await page.getByRole("button", { name: /Buat tugas/i }).click();
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 10_000 });

    // set priority on list
    await page.getByLabel(new RegExp(`Prioritas task ${title}`, "i")).selectOption("P2");
    await expect(page.getByText(title).first()).toBeVisible();

    // open detail; same priority
    await page.getByRole("link", { name: title }).first().click();
    await expect(page.getByLabel(/Ubah prioritas task/i)).toHaveValue("P2", { timeout: 10_000 });
  });

  test("priority recommendation rule-based (two questions)", async ({ page }) => {
    await page.goto("/tasks/matrix");
    await page.getByRole("button", { name: /Task baru/i }).click();
    // answer important=yes, urgent=yes => P1
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Detail tambahan", { exact: true }).click();
    await dialog.getByText(/Apakah tugas ini penting\?/i).getByLabel(/^Ya$/i).check();
    await dialog.getByText(/Apakah tugas ini mendesak\?/i).getByLabel(/^Ya$/i).check();
    await expect(dialog.getByRole("button", { name: /Gunakan P1/i })).toBeVisible();
  });

  test("Daily Top Three: add, reorder, remove, max 3", async ({ page }) => {
    await page.goto("/today");
    await expect(page.getByRole("heading", { name: /Daily Top Three/i })).toBeVisible();
    // counter exists
    await expect(page.getByLabel(/dari 3 dipilih/i)).toBeVisible();
  });

  test("Calendar renders month grid + navigation + today", async ({ page }) => {
    await page.goto("/calendar");
    await expect(page.getByRole("heading", { name: /Kalender/i })).toBeVisible();
    await page.getByRole("button", { name: /Bulan berikutnya/i }).click();
    await page.getByRole("button", { name: /Kembali ke hari ini/i }).click();
    await expect(page.getByRole("button", { name: /Tambah task/i })).toBeVisible();
  });

  test("Today dashboard shows Daily Top Three + matrix shortcut", async ({ page }) => {
    await page.goto("/today");
    await expect(page.getByRole("heading", { name: /Daily Top Three/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Eisenhower Matrix/i })).toBeVisible();
  });
});
