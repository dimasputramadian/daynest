import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useInAppNotifications } from "@/features/notifications/use-in-app-notifications";
import type { InAppNotification } from "@/lib/notifications/in-app";

type SoundMock = {
  play: ReturnType<typeof vi.fn>;
  preview: ReturnType<typeof vi.fn>;
  cleanup: ReturnType<typeof vi.fn>;
  setEnabled: ReturnType<typeof vi.fn>;
  claim: ReturnType<typeof vi.fn>;
  enabled: { value: boolean };
};

const sound = vi.hoisted<SoundMock>(() => ({
  play: vi.fn(async () => true),
  preview: vi.fn(async () => true),
  cleanup: vi.fn(),
  setEnabled: vi.fn(),
  claim: vi.fn(() => true),
  enabled: { value: true },
}));

vi.mock("@/lib/audio/notification-sound", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/audio/notification-sound")>();
  return {
    ...actual,
    NotificationSound: class {
      play = sound.play;
      preview = sound.preview;
      cleanup = sound.cleanup;
      setEnabled = sound.setEnabled;
    },
    claimNotificationSoundOnce: sound.claim,
    readNotificationSoundEnabled: () => sound.enabled.value,
    writeNotificationSoundEnabled: vi.fn(),
  };
});

type FetchCall = { url: string; init?: RequestInit };

function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function notification(overrides: Partial<InAppNotification> = {}): InAppNotification {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    kind: "task_deadline",
    title: "Beli susu",
    message: "Tugas Beli susu telah melewati deadline.",
    url: "/tasks/11111111-1111-4111-8111-111111111111",
    entity_id: "11111111-1111-4111-8111-111111111111",
    read_at: null,
    created_at: new Date("2026-12-08T02:01:00Z").toISOString(),
    ...overrides,
  };
}

let items: InAppNotification[] = [];
let visibility: DocumentVisibilityState = "visible";

function mockFetch() {
  const calls: FetchCall[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    calls.push({ url, init });
    if (url.includes("/sync")) return jsonResponse({ ok: true });
    return jsonResponse({ ok: true, notifications: items, unreadCount: items.filter((n) => n.read_at === null).length });
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fn };
}

function Probe() {
  const state = useInAppNotifications("task_deadline", 60_000, true);
  return (
    <div>
      <span data-testid="unread">{state.unreadCount}</span>
      <button type="button" onClick={() => void state.refresh()}>
        refresh
      </button>
    </div>
  );
}

async function focusApp() {
  window.dispatchEvent(new Event("focus"));
}

beforeEach(() => {
  items = [];
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  sound.play.mockClear();
  sound.preview.mockClear();
  sound.cleanup.mockClear();
  sound.setEnabled.mockClear();
  sound.claim.mockClear();
  sound.claim.mockImplementation(() => true);
  sound.enabled.value = true;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete (document as unknown as { visibilityState?: DocumentVisibilityState }).visibilityState;
});

describe("in-app notification sound wiring", () => {
  it("never rings on the initial load, even with existing unread notifications", async () => {
    items = [notification()];
    mockFetch();

    render(<Probe />);

    expect(await screen.findByText("1")).toBeInTheDocument();
    await waitFor(() => expect(sound.cleanup).not.toHaveBeenCalled());
    expect(sound.play).not.toHaveBeenCalled();
    expect(sound.claim).not.toHaveBeenCalled();
  });

  it("rings once for a new notification and not again while it stays new", async () => {
    mockFetch();
    render(<Probe />);
    await screen.findByText("0");

    items = [notification()];
    await focusApp();

    await waitFor(() => expect(sound.play).toHaveBeenCalledTimes(1));
    expect(sound.claim).toHaveBeenCalledWith(notification().id);
    expect(sound.setEnabled).toHaveBeenCalledWith(true);

    await focusApp();
    await waitFor(() => expect(screen.getByTestId("unread")).toHaveTextContent("1"));
    expect(sound.play).toHaveBeenCalledTimes(1);
  });

  it("stays silent while the tab is hidden and while sound is disabled", async () => {
    mockFetch();
    render(<Probe />);
    await screen.findByText("0");

    visibility = "hidden";
    items = [notification()];
    await focusApp();
    await waitFor(() => expect(screen.getByTestId("unread")).toHaveTextContent("1"));
    expect(sound.play).not.toHaveBeenCalled();

    visibility = "visible";
    sound.enabled.value = false;
    items = [notification(), notification({ id: "22222222-2222-4222-8222-222222222222" })];
    fireEvent.click(screen.getByRole("button", { name: "refresh" }));
    await waitFor(() => expect(screen.getByTestId("unread")).toHaveTextContent("2"));
    expect(sound.play).not.toHaveBeenCalled();
  });

  it("does not duplicate a chime another tab already claimed", async () => {
    mockFetch();
    render(<Probe />);
    await screen.findByText("0");

    sound.claim.mockImplementation(() => false);
    items = [notification()];
    await focusApp();

    await waitFor(() => expect(sound.claim).toHaveBeenCalled());
    expect(sound.play).not.toHaveBeenCalled();
  });

  it("cleans up the audio controller on unmount", async () => {
    mockFetch();
    items = [notification()];
    const view = render(<Probe />);
    await screen.findByText("1");

    // Trigger one chime so the controller exists.
    items = [notification(), notification({ id: "22222222-2222-4222-8222-222222222222" })];
    await focusApp();
    await waitFor(() => expect(sound.play).toHaveBeenCalledTimes(1));

    view.unmount();
    expect(sound.cleanup).toHaveBeenCalledTimes(1);
  });
});
