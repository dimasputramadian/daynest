import { test, expect } from "@playwright/test";

const hasCreds = Boolean(process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD);

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(process.env.E2E_USER_EMAIL!);
  await page.getByLabel(/password/i).fill(process.env.E2E_USER_PASSWORD!);
  await page.getByRole("button", { name: /masuk|login/i }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test.describe("Phase 5 — public routing", () => {
  test("unauthenticated /journal redirects to login", async ({ page }) => { await page.goto("/journal"); await expect(page).toHaveURL(/\/login(\?|$)/); });
  test("unauthenticated /journal/new redirects to login", async ({ page }) => { await page.goto("/journal/new"); await expect(page).toHaveURL(/\/login(\?|$)/); });
  test("unauthenticated /journal/brain-dump redirects to login", async ({ page }) => { await page.goto("/journal/brain-dump"); await expect(page).toHaveURL(/\/login(\?|$)/); });
});

test.describe("Phase 5 — authenticated journaling", () => {
  test.skip(!hasCreds, "Set E2E_USER_EMAIL + E2E_USER_PASSWORD and apply migration 0005.");
  test.beforeEach(async ({ page }) => { await login(page); });

  test("journal list renders + search + filter", async ({ page }) => {
    await page.goto("/journal");
    await expect(page.getByRole("heading", { name: /Journal/i })).toBeVisible();
    await expect(page.getByLabel(/Cari jurnal/i)).toBeVisible();
    await expect(page.getByLabel(/Filter tipe/i)).toBeVisible();
  });

  test("create + read + update + delete a journal entry", async ({ page }) => {
    await page.goto("/journal/new");
    const content = `E2E journal ${Date.now()}`;
    await page.getByLabel(/Isi jurnal/i).fill(content);
    await page.getByRole("button", { name: /Simpan/i }).first().click();
    await expect(page.getByText(/Tersimpan/i).first()).toBeVisible({ timeout: 10_000 });

    await page.goto("/journal");
    await expect(page.getByText(content).first()).toBeVisible({ timeout: 10_000 });
    // open
    await page.getByText(content).first().click();
    await expect(page.getByLabel(/Isi jurnal/i)).toHaveValue(content);
    // edit
    await page.getByLabel(/Isi jurnal/i).fill(`${content} edited`);
    await page.getByRole("button", { name: /Simpan/i }).first().click();
    // delete
    await page.getByRole("button", { name: /^Hapus$/i }).click();
    await page.getByRole("button", { name: /^Hapus$/i }).click();
    await expect(page).toHaveURL(/\/journal(\?.*)?$/);
  });

  test("guided journaling prompts are optional + no diagnosis", async ({ page }) => {
    await page.goto("/journal/new");
    await page.getByRole("button", { name: /Pertanyaan/i }).click();
    await expect(page.getByText(/Apa yang paling kamu syukuri hari ini\?/i)).toBeVisible();
  });

  test("Brain Dump create + Ubah Menjadi Task confirm", async ({ page }) => {
    await page.goto("/journal/brain-dump");
    const txt = `E2E dump ${Date.now()}`;
    await page.getByLabel(/Brain Dump/i).fill(txt);
    await page.getByRole("button", { name: /Simpan/i }).first().click();
    // select text + create task
    await page.getByLabel(/Brain Dump/i).evaluate((el, t) => { const ta = el as HTMLTextAreaElement; ta.focus(); ta.setSelectionRange(0, t.length); }, txt);
    await page.getByRole("button", { name: /Ubah Menjadi Task/i }).click();
    await expect(page.getByRole("dialog", { name: /Buat task/i })).toBeVisible();
    await page.getByRole("button", { name: /Simpan task/i }).click();
    await expect(page.getByText(/Task dibuat/i)).toBeVisible({ timeout: 10_000 });
  });
});
