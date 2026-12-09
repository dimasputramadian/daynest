import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { BreathingExercise } from "@/features/breathing/components/BreathingExercise";

function stubEnv() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
}

beforeEach(stubEnv);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function getButton(name: RegExp | string) {
  return screen.getByRole("button", { name });
}

function getRadio(name: RegExp | string) {
  return screen.getByRole("radio", { name });
}

describe("Phase 6 - BreathingExercise rendering", () => {
  it("renders title-less immersive controls, techniques, durations, safety", () => {
    render(<BreathingExercise />);

    // controls
    expect(getButton(/Mulai/)).toBeInTheDocument();
    expect(getButton(/Jeda/)).toBeInTheDocument();
    expect(getButton(/Lanjutkan/)).toBeInTheDocument();
    expect(getButton(/Ulangi/)).toBeInTheDocument();
    expect(getButton(/Selesai/)).toBeInTheDocument();

    // fullscreen icon-only button has Indonesian label + tooltip
    const fs = getButton("Masuk layar penuh");
    expect(fs).toBeInTheDocument();

    // available techniques
    expect(getRadio(/Pernapasan Lembut/)).toBeInTheDocument();
    expect(getRadio(/Pernapasan Rileks/)).toBeInTheDocument();
    const box = getRadio(/Pernapasan Kotak/);
    expect(box).toBeEnabled();

    // durations 1/3/5
    expect(getRadio(/1 menit/)).toBeInTheDocument();
    expect(getRadio(/3 menit/)).toBeInTheDocument();
    expect(getRadio(/5 menit/)).toBeInTheDocument();

    // safety copy + optional hold note + no guilt
    expect(screen.getByText(/Berhenti jika merasa pusing/i)).toBeInTheDocument();
    expect(screen.getByText(/tidak wajib/i)).toBeInTheDocument();
    expect(screen.getByText(/bukan pengganti bantuan profesional/i)).toBeInTheDocument();

    // countdown region + progressbar
    expect(screen.getByLabelText(/Sisa sesi/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progres sesi" })).toBeInTheDocument();
  });

  it("exits guests to the landing page and signed-in users to the account home", () => {
    const { rerender } = render(<BreathingExercise />);
    expect(screen.getByLabelText("Keluar dari Breathe")).toHaveAttribute("href", "/");

    rerender(<BreathingExercise isAuthenticated />);
    expect(screen.getByLabelText("Keluar dari Breathe")).toHaveAttribute("href", "/today");
  });

  it("server and first client render the same exit link for everyone (hydration-safe)", () => {
    // Auth is server-derived and a stale/prefetched RSC payload must never cause
    // a server/client href mismatch. SSR must always emit the guest href.
    const serverHtml = renderToString(<BreathingExercise isAuthenticated />);
    expect(serverHtml).toContain('href="/"');
    expect(serverHtml).not.toContain('href="/today"');
  });

  it("default technique is gentle (no hold), default duration 3 minutes", () => {
    render(<BreathingExercise />);
    expect(getRadio(/Pernapasan Lembut/)).toHaveAttribute("aria-checked", "true");
    expect(getRadio(/3 menit/)).toHaveAttribute("aria-checked", "true");
  });
});

describe("Phase 6 - controls state machine", () => {
  it("Mulai -> running; Jeda -> paused -> Lanjutkan; Ulangi resets; Selesai stops", () => {
    render(<BreathingExercise />);

    const start = getButton(/Mulai/);
    expect(getButton(/Jeda/)).toBeDisabled();
    expect(getButton(/Lanjutkan/)).toBeDisabled();

    fireEvent.click(start);
    // running: start locked, pause enabled
    expect(getButton(/Mulai/)).toBeDisabled();
    expect(getButton(/Jeda/)).toBeEnabled();
    // technique/duration locked while active
    expect(getRadio(/Pernapasan Rileks/)).toBeDisabled();
    expect(getRadio(/1 menit/)).toBeDisabled();

    fireEvent.click(getButton(/Jeda/));
    expect(getButton(/Lanjutkan/)).toBeEnabled();
    expect(getButton(/Jeda/)).toBeDisabled();

    fireEvent.click(getButton(/Lanjutkan/));
    expect(getButton(/Jeda/)).toBeEnabled();
    expect(getButton(/Lanjutkan/)).toBeDisabled();

    // Selesai stops everything
    fireEvent.click(getButton(/Selesai/));
    expect(getButton(/Mulai/)).toBeEnabled();
    expect(getButton(/Jeda/)).toBeDisabled();

    // restart then Ulangi resets
    fireEvent.click(getButton(/Mulai/));
    fireEvent.click(getButton(/Ulangi/));
    expect(getButton(/Mulai/)).toBeEnabled();
  });

  it("no double session on rapid Mulai clicks", () => {
    const { container } = render(<BreathingExercise />);
    const start = getButton(/Mulai/);
    fireEvent.click(start);
    fireEvent.click(start); // disabled + guard
    fireEvent.click(start);
    // only one active session: start locked, exactly one pause-enabled state
    expect(getButton(/Mulai/)).toBeDisabled();
    expect(getButton(/Jeda/)).toBeEnabled();
    // single progressbar, single orb
    expect(container.querySelectorAll('[role="progressbar"]').length).toBe(1);
    expect(container.querySelectorAll(".breathe-orb-circles").length).toBe(1);
  });

  it("box can be selected and shows optional-hold note", () => {
    render(<BreathingExercise />);
    fireEvent.click(getRadio(/Pernapasan Kotak/));
    expect(getRadio(/Pernapasan Kotak/)).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/Tahan napas bersifat opsional/i)).toBeInTheDocument();
  });

  it("duration selection 1/3/5 updates selection", () => {
    render(<BreathingExercise />);
    fireEvent.click(getRadio(/1 menit/));
    expect(getRadio(/1 menit/)).toHaveAttribute("aria-checked", "true");
    fireEvent.click(getRadio(/5 menit/));
    expect(getRadio(/5 menit/)).toHaveAttribute("aria-checked", "true");
  });

  it("ignores a stale playback result after the session is stopped", async () => {
    let resolvePlay: (() => void) | null = null;
    class FakeAudio {
      loop = false;
      preload = "";
      volume = 1;
      muted = false;
      currentTime = 0;
      src = "";
      error = null;
      readyState = 0;
      paused = true;
      addEventListener = vi.fn();
      removeAttribute = vi.fn();
      play = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolvePlay = resolve;
          }),
      );
      pause = vi.fn();
    }
    vi.stubGlobal("Audio", FakeAudio as unknown as typeof Audio);

    render(<BreathingExercise />);
    fireEvent.click(getButton(/Mulai/));
    // Stop before play() settles: the late result belongs to the dead session.
    fireEvent.click(getButton(/Selesai/));
    await act(async () => {
      resolvePlay?.();
      await Promise.resolve();
    });

    expect(screen.queryByRole("status")).toBeNull();
  });
});
