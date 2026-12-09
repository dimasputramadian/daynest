import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { toast } from "sonner";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { PreferencesSections } from "@/features/settings/components/PreferencesSections";
import type { SettingsPreferences } from "@/features/settings/data";
import { IN_APP_NOTIFICATION_SOUND_SRC } from "@/lib/audio/notification-sound";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/features/settings/actions", () => ({ updatePreferences: vi.fn() }));
vi.mock("@/features/notifications/PushPermissionControls", () => ({ PushPermissionControls: () => null }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() } }));

const preferences: SettingsPreferences = {
  theme: "system",
  timezone: "Asia/Jakarta",
  defaultFocusMinutes: 25,
  defaultShortBreakMinutes: 5,
  defaultLongBreakMinutes: 15,
  timerSoundEnabled: true,
  timerSoundVolume: 0.7,
  reducedMotion: "system",
  pushDeadlineReminders: false,
  pushDailyPlanning: false,
  dailyPlanningReminderTime: "08:00",
};

it("hydrates with the account theme, then highlights the theme saved on the device", async () => {
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addListener: vi.fn(), removeListener: vi.fn() }));
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));

  const previousClass = document.documentElement.className;
  const previousColorScheme = document.documentElement.style.colorScheme;
  const container = document.createElement("div");
  document.body.append(container);
  let root: Root | undefined;

  const settings = (
    <ThemeProvider>
      <PreferencesSections initial={preferences} />
    </ThemeProvider>
  );
  const radio = (value: string) => container.querySelector<HTMLInputElement>(`input[name="theme"][value="${value}"]`);

  try {
    container.innerHTML = renderToString(settings);
    expect(radio("system")).toBeChecked();
    expect(radio("system")?.closest("label")).toHaveClass("border-primary");

    storage.set("theme", "dark");
    await act(async () => { root = hydrateRoot(container, settings); });

    expect(consoleError).not.toHaveBeenCalled();
    expect(radio("dark")).toBeChecked();
    expect(radio("dark")?.closest("label")).toHaveClass("border-primary");
    expect(radio("system")?.closest("label")).toHaveClass("border-border");
  } finally {
    await act(async () => root?.unmount());
    container.remove();
    document.documentElement.className = previousClass;
    document.documentElement.style.colorScheme = previousColorScheme;
    vi.unstubAllGlobals();
    consoleError.mockRestore();
  }
});

it("lets the user play and retry the notification preview when playback fails", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    new Response(null, { status: url === IN_APP_NOTIFICATION_SOUND_SRC ? 404 : 200 }),
  ));
  const play = vi.spyOn(HTMLMediaElement.prototype, "play")
    .mockRejectedValueOnce(new DOMException("Audio temporarily unavailable", "NotSupportedError"))
    .mockResolvedValueOnce(undefined);
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  const view = render(<PreferencesSections initial={preferences} />);

  try {
    await act(async () => {});
    const preview = screen.getByRole("button", { name: "Coba suara notifikasi" });
    expect(preview).toBeEnabled();

    fireEvent.click(preview);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Suara notifikasi belum bisa diputar. Coba lagi."));
    expect(preview).toBeEnabled();

    fireEvent.click(preview);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Pratinjau suara notifikasi diputar."));
    expect(play).toHaveBeenCalledTimes(2);
    expect(play.mock.contexts[0]).not.toBe(play.mock.contexts[1]);
    expect(new URL((play.mock.contexts[1] as HTMLAudioElement).src).pathname).toBe(IN_APP_NOTIFICATION_SOUND_SRC);
  } finally {
    view.unmount();
    play.mockRestore();
    pause.mockRestore();
    vi.unstubAllGlobals();
  }
});
