import { test, expect } from "@playwright/test";

// Phase 6 — Breathing Exercise. Public route; no DB required.

test.describe("Phase 6 Breathe — public + controls", () => {
  test("renders immersive breathe without redirect or duplicate shell", async ({ page }) => {
    await page.goto("/breathe");
    await expect(page).toHaveURL(/\/breathe$/);
    await expect(page.getByRole("button", { name: "Mulai" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Masuk layar penuh" })).toBeVisible();
    // no app sidebar / bottom nav (immersive), no duplicate shell
    await expect(page.locator("aside")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Navigasi utama" })).toHaveCount(0);
    // optimized cover image
    const img = page.locator("img").first();
    await expect(img).toHaveAttribute("src", /breathe-cover\.webp/);
    // safety copy
    await expect(page.getByText(/Berhenti jika merasa pusing/i)).toBeVisible();
  });

  test("techniques + durations; Box enabled with optional holds; no forced hold", async ({ page }) => {
    await page.goto("/breathe");
    await expect(page.getByRole("radio", { name: /Pernapasan Lembut/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: /Pernapasan Rileks/ })).toBeVisible();
    const box = page.getByRole("radio", { name: /Pernapasan Kotak/ });
    await expect(box).toBeEnabled();
    await box.click();
    await expect(box).toBeChecked();
    await expect(page.getByText(/Tahan napas bersifat opsional/i)).toBeVisible();
    for (const d of ["1 menit", "3 menit", "5 menit"]) await expect(page.getByRole("radio", { name: d })).toBeVisible();
  });

  test("start / pause / resume / selesai / ulangi; no double session", async ({ page }) => {
    await page.goto("/breathe");
    await page.getByRole("radio", { name: "1 menit" }).click();

    const start = page.getByRole("button", { name: "Mulai" });
    await start.click();
    await expect(start).toBeDisabled(); // no double session
    await expect(page.getByRole("button", { name: "Jeda" })).toBeEnabled();
    await expect(page.getByRole("progressbar", { name: "Progres sesi" })).toHaveCount(1);
    await expect(page.getByLabel(/Sisa sesi/)).toBeVisible();

    await page.getByRole("button", { name: "Jeda" }).click();
    await expect(page.getByRole("button", { name: "Lanjutkan" })).toBeEnabled();
    const atPause = await page.getByLabel(/Sisa sesi/).innerText();
    await page.waitForTimeout(800);
    await expect(page.getByLabel(/Sisa sesi/)).toHaveText(atPause); // frozen while paused

    await page.getByRole("button", { name: "Lanjutkan" }).click();
    await expect(page.getByRole("button", { name: "Jeda" })).toBeEnabled();

    await page.getByRole("button", { name: "Selesai" }).click();
    await expect(page.getByRole("button", { name: "Mulai" })).toBeEnabled();

    await page.getByRole("button", { name: "Mulai" }).click();
    await page.getByRole("button", { name: "Ulangi" }).click();
    await expect(page.getByRole("button", { name: "Mulai" })).toBeEnabled();
  });

  test("fullscreen enter/exit; stop always visible; no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 851 });
    await page.goto("/breathe");
    await page.getByRole("button", { name: "Masuk layar penuh" }).click();
    await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
    await expect(page.getByRole("button", { name: "Selesai" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
    // no horizontal overflow on mobile
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("reduced motion: static orb, instructions + countdown still work", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/breathe");
    await page.getByRole("radio", { name: "1 menit" }).click();
    await page.getByRole("button", { name: "Mulai" }).click();
    await expect(page.locator("p.font-serif").first()).toBeVisible();
    await expect(page.getByLabel(/Sisa sesi/)).toBeVisible();
    const before = await page.getByLabel(/Sisa sesi/).innerText();
    const orb1 = await page.locator(".breathe-orb-circles").evaluate((el) => (el as HTMLElement).style.transform);
    await page.waitForTimeout(1200);
    const orb2 = await page.locator(".breathe-orb-circles").evaluate((el) => (el as HTMLElement).style.transform);
    expect(orb1).toBe(orb2); // orb static
    expect(before).not.toBe(""); // countdown present
    await context.close();
  });
});
