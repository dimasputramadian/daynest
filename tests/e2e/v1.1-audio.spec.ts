import { expect, test, type Page } from "@playwright/test";

type AudioSummary = {
  src: string;
  play: number;
  pause: number;
  paused: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  loop: boolean;
  error: string | null;
};

/**
 * In-memory Audio spy. Records the real element's play/pause calls without
 * changing playback, so the browser test verifies wiring (and fade values)
 * even when headless audio output is muted.
 */
async function installAudioSpy(page: Page) {
  await page.addInitScript(() => {
    const NativeAudio = window.Audio;
    const log: Array<{
      el: HTMLAudioElement;
      src: string;
      play: number;
      pause: number;
      error: string | null;
    }> = [];

    const TrackedAudio = new Proxy(NativeAudio, {
      construct(target, args: unknown[]) {
        const el = Reflect.construct(target, args) as HTMLAudioElement;
        const record = { el, src: el.src, play: 0, pause: 0, error: null as string | null };
        const nativePlay = el.play.bind(el);
        const nativePause = el.pause.bind(el);
        el.play = () => {
          record.play += 1;
          const promise = nativePlay();
          promise.catch((error: unknown) => {
            record.error = String(error);
          });
          return promise;
        };
        el.pause = () => {
          record.pause += 1;
          nativePause();
        };
        log.push(record);
        return el;
      },
    });

    (window as unknown as { Audio: typeof Audio }).Audio = TrackedAudio;
    (window as unknown as { __audioSummaries: () => AudioSummary[] }).__audioSummaries = () =>
      log.map((record) => ({
        src: record.el.src,
        play: record.play,
        pause: record.pause,
        paused: record.el.paused,
        muted: record.el.muted,
        volume: record.el.volume,
        currentTime: record.el.currentTime,
        loop: record.el.loop,
        error: record.error,
      }));
  });
}

async function audioSummaries(page: Page): Promise<AudioSummary[]> {
  return page.evaluate(() =>
    (window as unknown as { __audioSummaries: () => AudioSummary[] }).__audioSummaries(),
  );
}

async function findAudio(page: Page, fragment: string) {
  const found = (await audioSummaries(page)).find((item) => item.src.includes(fragment));
  expect(found, `audio element for ${fragment}`).toBeDefined();
  return found!;
}

test.describe("Daynest v1.1 audio", () => {
  test("breathing ambience fades in, follows pause/resume, and stops", async ({ page }) => {
    await installAudioSpy(page);
    await page.goto("/breathe");

    await page.getByRole("button", { name: "Mulai" }).click();

    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).play)
      .toBe(1);

    // The very first play() call comes from the click; the fade starts audible
    // instead of sitting at volume 0.
    const initial = await findAudio(page, "/audio/breathing/nature-ambience.mp3");
    expect(initial.volume).toBeGreaterThan(0);
    expect(initial.paused).toBe(false); // the click gesture was accepted by the browser
    expect(initial.loop).toBe(true);
    expect(initial.error).toBeNull();
    // honest feedback: persistent status line + toast, based on the real play() result
    await expect(page.locator('p[role="status"]')).toHaveText(/Suara alam aktif/);
    await expect(page.getByText("Suara alam aktif.", { exact: true })).toBeVisible();

    // fade-in reaches the persisted/default volume instead of starting abruptly
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).volume, {
        timeout: 4_000,
      })
      .toBeGreaterThan(0.4);

    // the media clock must advance: play() resolving alone is not enough proof
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).currentTime, {
        timeout: 5_000,
      })
      .toBeGreaterThan(0);

    await page.getByRole("button", { name: "Jeda" }).click();
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).pause)
      .toBeGreaterThanOrEqual(1);

    const pausedAt = (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).currentTime;
    await page.getByRole("button", { name: "Lanjutkan" }).click();
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).play)
      .toBe(2);
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).currentTime)
      .toBeGreaterThan(pausedAt);

    await page.getByRole("button", { name: "Selesai" }).click();
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).pause)
      .toBeGreaterThanOrEqual(2);
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).currentTime)
      .toBe(0);
  });

  test("reports a failed playback instead of claiming success", async ({ page }) => {
    await installAudioSpy(page);
    // Simulate a missing/unreadable asset: play() must reject, not resolve.
    await page.route("**/audio/breathing/nature-ambience.mp3*", (route) => route.abort());
    await page.goto("/breathe");
    await page.getByRole("button", { name: "Mulai" }).click();

    await expect(page.locator('p[role="status"]')).toHaveText(/tidak didukung|gagal diputar/);
    await expect(
      page.getByText(/Suara alam (gagal diputar|tidak didukung)/).first(),
    ).toBeVisible();
  });

  test("breathing ambience volume, mute and persistence follow the controls", async ({ page }) => {
    await installAudioSpy(page);
    await page.goto("/breathe");
    await page.getByRole("button", { name: "Mulai" }).click();

    // let the fade-in settle before changing the slider
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).volume, {
        timeout: 4_000,
      })
      .toBeGreaterThan(0.4);

    const slider = page.getByRole("slider", { name: "Volume suara alam" });
    await slider.press("Home");
    for (let step = 0; step < 30; step += 1) await slider.press("ArrowRight");

    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).volume)
      .toBeCloseTo(0.3, 1);
    expect(
      JSON.parse((await page.evaluate(() => localStorage.getItem("daynest.breathing.ambience"))) ?? "{}"),
    ).toMatchObject({ volume: 0.3, muted: false });

    await page.getByRole("button", { name: "Matikan suara alam" }).click();
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).muted)
      .toBe(true);
    // muting never pauses the ambience; the session keeps running silently
    expect((await findAudio(page, "/audio/breathing/nature-ambience.mp3")).paused).toBe(false);

    await page.getByRole("button", { name: "Aktifkan suara alam" }).click();
    await expect
      .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).muted)
      .toBe(false);
    expect(
      JSON.parse((await page.evaluate(() => localStorage.getItem("daynest.breathing.ambience"))) ?? "{}"),
    ).toMatchObject({ volume: 0.3, muted: false });
  });

  test("ambience starts for every breathing technique", async ({ page }) => {
    await installAudioSpy(page);
    await page.goto("/breathe");

    for (const technique of ["Pernapasan Lembut", "Pernapasan Rileks", "Pernapasan Kotak"]) {
      await page.getByRole("radio", { name: technique }).click();
      const before =
        (await audioSummaries(page)).find((item) =>
          item.src.includes("/audio/breathing/nature-ambience.mp3"),
        )?.play ?? 0;

      await page.getByRole("button", { name: "Mulai" }).click();
      await expect
        .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).play)
        .toBe(before + 1);
      await expect
        .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).currentTime)
        .toBeGreaterThan(0);
      expect((await findAudio(page, "/audio/breathing/nature-ambience.mp3")).loop).toBe(true);

      await page.getByRole("button", { name: "Selesai" }).click();
      await expect
        .poll(async () => (await findAudio(page, "/audio/breathing/nature-ambience.mp3")).paused)
        .toBe(true);
    }
  });

  test("focus timer preview plays the provided completion sound", async ({ page }) => {
    await installAudioSpy(page);
    await page.goto("/focus");

    await page.getByRole("button", { name: "Coba suara timer" }).click();

    await expect.poll(async () => (await findAudio(page, "/audio/timer/timer-complete.mp3")).play).toBe(1);
    await page.waitForTimeout(300);
    expect((await findAudio(page, "/audio/timer/timer-complete.mp3")).error).toBeNull();
  });
});
