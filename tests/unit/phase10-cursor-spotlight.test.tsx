import * as React from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CursorSpotlight } from "@/components/brand/cursor-spotlight";

function mockMatchMedia({ hoverFine = true, reduced = false } = {}) {
  const listeners = new Map<string, Set<() => void>>();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduced : query.includes("hover: hover") ? hoverFine : false,
    media: query,
    addEventListener: vi.fn((_: string, cb: () => void) => {
      listeners.set(query, (listeners.get(query) ?? new Set()).add(cb));
    }),
    removeEventListener: vi.fn((_: string, cb: () => void) => listeners.get(query)?.delete(cb)),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
    onchange: null,
  }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Phase 10 CursorSpotlight", () => {
  it("renders decorative pointer-transparent overlay", () => {
    mockMatchMedia();
    const { container } = render(
      <div>
        <CursorSpotlight />
      </div>,
    );
    const el = container.querySelector(".cursor-spotlight");
    expect(el).not.toBeNull();
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el?.querySelector(".cursor-spotlight-glow")).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("does not attach pointer listeners on touch / coarse pointers", () => {
    mockMatchMedia({ hoverFine: false });
    const addSpy = vi.spyOn(window, "addEventListener");
    const { container } = render(
      <div>
        <CursorSpotlight />
      </div>,
    );
    const parent = container.querySelector(".cursor-spotlight")?.parentElement;
    expect(parent).not.toBeNull();
    // No pointermove registered on parent when hoverFine is false.
    // We assert matchMedia was consulted for hover+pointer.
    expect(window.matchMedia).toHaveBeenCalledWith("(hover: hover) and (pointer: fine)");
    expect(addSpy).not.toHaveBeenCalledWith("pointermove", expect.anything(), expect.anything());
  });

  it("schedules rAF (no React state) on pointermove when motion allowed; cancels on unmount", () => {
    mockMatchMedia();
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
    const cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);

    let parent: HTMLElement | null = null;
    const { container, unmount } = render(
      <div>
        <CursorSpotlight />
      </div>,
    );
    parent = container.querySelector(".cursor-spotlight")?.parentElement ?? null;
    expect(parent).not.toBeNull();

    const event = new Event("pointermove") as PointerEvent;
    Object.defineProperty(event, "pointerType", { value: "mouse" });
    Object.defineProperty(event, "clientX", { value: 50 });
    Object.defineProperty(event, "clientY", { value: 60 });
    parent!.dispatchEvent(event);

    expect(rafSpy).toHaveBeenCalled();
    unmount();
    // cancel called only if raf pending (1) or on cleanup when raf != 0; our raf stayed pending (never flushed).
    expect(cancelSpy).toHaveBeenCalledWith(1);
  });
});
