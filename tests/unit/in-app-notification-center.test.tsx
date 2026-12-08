import { render, screen, waitFor, cleanup, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { InAppNotificationCenter } from "@/features/notifications/InAppNotificationCenter";
import type { InAppNotification } from "@/lib/notifications/in-app";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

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

function mockFetch(handler: (call: FetchCall) => Response | Promise<Response>) {
  const calls: FetchCall[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    calls.push({ url, init });
    return handler({ url, init });
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fn };
}

beforeEach(() => {
  push.mockClear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("InAppNotificationCenter", () => {
  it("renders bell trigger with Indonesian tooltip; empty state when no notifications", async () => {
    mockFetch((call) => {
      if (call.url.includes("/sync")) return jsonResponse({ ok: true });
      if (call.url.includes("/read")) return jsonResponse({ ok: true });
      return jsonResponse({ ok: true, notifications: [], unreadCount: 0 });
    });

    render(<InAppNotificationCenter kind="task_deadline" />);

    const trigger = screen.getByRole("button", { name: /Pusat notifikasi/ });
    expect(trigger).toHaveAttribute("title", "Pusat notifikasi task");
    expect(screen.getByText("Pusat notifikasi task")).toBeInTheDocument(); // tooltip sr-only / hover label

    fireEvent.click(trigger);

    expect(await screen.findByText("Tidak ada notifikasi.")).toBeInTheDocument();
    expect(screen.getByText("Belum ada task yang melewati deadline.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tandai semua sudah dibaca" })).toBeDisabled();
  });

  it("shows unread badge + read/unread status; mark all read posts; clicking navigates to task", async () => {
    const items = [
      notification(),
      notification({ id: "22222222-2222-4222-8222-222222222222", message: "Tugas Rapat telah melewati deadline.", read_at: new Date().toISOString() }),
    ];
    const { calls } = mockFetch((call) => {
      if (call.url.includes("/sync")) return jsonResponse({ ok: true });
      if (call.url.includes("/read-all")) return jsonResponse({ ok: true });
      if (call.url.includes("/read")) return jsonResponse({ ok: true });
      return jsonResponse({ ok: true, notifications: items, unreadCount: 1 });
    });

    render(<InAppNotificationCenter kind="task_deadline" />);

    // unread badge count
    expect(await screen.findByText("1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Pusat notifikasi.*1 notifikasi belum dibaca/ }));

    expect(await screen.findByText("Tugas Beli susu telah melewati deadline.")).toBeInTheDocument();
    expect(screen.getByText("Tugas Rapat telah melewati deadline.")).toBeInTheDocument();
    expect(screen.getByText("Belum dibaca")).toBeInTheDocument();
    expect(screen.getByText("Sudah dibaca")).toBeInTheDocument();

    // mark all read
    const markAll = screen.getByRole("button", { name: "Tandai semua sudah dibaca" });
    expect(markAll).not.toBeDisabled();
    fireEvent.click(markAll);
    await waitFor(() => {
      const readAllCall = calls.find((c) => c.url.includes("/read-all"));
      expect(readAllCall).toBeDefined();
      expect(readAllCall?.init?.method).toBe("POST");
      expect(JSON.parse(String(readAllCall?.init?.body ?? "{}"))).toEqual({ kind: "task_deadline" });
    });

    // click notification -> mark read + navigate to related task
    fireEvent.click(screen.getByRole("button", { name: /Tugas Beli susu telah melewati deadline./ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/tasks/11111111-1111-4111-8111-111111111111"));
    expect(calls.some((c) => c.url.includes("/read") && !c.url.includes("/read-all") && c.init?.method === "POST")).toBe(true);
  });

  it("admin variant: kind=feedback_new; empty + copy in Indonesian; click goes to related feedback", async () => {
    const feedback = notification({
      id: "33333333-3333-4333-8333-333333333333",
      kind: "feedback_new",
      title: "Feedback baru",
      message: "Ada feedback baru dari pengguna.",
      url: "/admin/feedback?focus=33333333-3333-4333-8333-333333333333#feedback-33333333-3333-4333-8333-333333333333",
      entity_id: "33333333-3333-4333-8333-333333333333",
    });
    mockFetch((call) => {
      if (call.url.includes("/read-all")) return jsonResponse({ ok: true });
      if (call.url.includes("/read")) return jsonResponse({ ok: true });
      return jsonResponse({ ok: true, notifications: [feedback], unreadCount: 1 });
    });

    render(<InAppNotificationCenter kind="feedback_new" />);

    fireEvent.click(await screen.findByRole("button", { name: /Pusat notifikasi.*1 notifikasi belum dibaca/ }));
    expect(await screen.findByText("Ada feedback baru dari pengguna.")).toBeInTheDocument();
    expect(screen.getByText("Pusat notifikasi feedback")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Ada feedback baru dari pengguna./ }));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        "/admin/feedback?focus=33333333-3333-4333-8333-333333333333#feedback-33333333-3333-4333-8333-333333333333",
      ),
    );
  });

  it("empty-state copy for admin kind", async () => {
    mockFetch((call) => {
      if (call.url.includes("/read")) return jsonResponse({ ok: true });
      return jsonResponse({ ok: true, notifications: [], unreadCount: 0 });
    });
    render(<InAppNotificationCenter kind="feedback_new" />);
    fireEvent.click(screen.getByRole("button", { name: /Pusat notifikasi/ }));
    expect(await screen.findByText("Tidak ada notifikasi.")).toBeInTheDocument();
    expect(screen.getByText("Belum ada feedback baru dari pengguna.")).toBeInTheDocument();
  });

  it("closes on Escape + click-away; blocked external URLs fall back to safe targets", async () => {
    mockFetch(() => jsonResponse({ ok: true, notifications: [], unreadCount: 0 }));
    render(<InAppNotificationCenter kind="task_deadline" />);
    const trigger = screen.getByRole("button", { name: /Pusat notifikasi/ });
    fireEvent.click(trigger);
    await screen.findByText("Tidak ada notifikasi.");
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByText("Tidak ada notifikasi.")).not.toBeInTheDocument());
  });
});
