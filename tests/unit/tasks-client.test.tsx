import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TasksClient } from "@/features/tasks/components/TasksClient";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/features/tasks/actions", () => ({ createTask: vi.fn(), setTaskStatus: vi.fn() }));
vi.mock("@/features/tasks/components/CategoryManager", () => ({ CategoryManager: () => null }));

afterEach(() => vi.unstubAllGlobals());

it("focuses and scrolls to the new task form on mobile, then validates its deadline", async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(width < 64rem)",
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  const scroll = vi.fn();

  render(<TasksClient view="all" tasks={[]} categories={[]} timezone="Asia/Jakarta" today="2026-12-10" />);
  fireEvent.click(screen.getByRole("button", { name: "Tugas baru" }));

  const heading = screen.getByRole("heading", { name: "Tugas baru" });
  heading.scrollIntoView = scroll;
  await waitFor(() => expect(scroll).toHaveBeenCalledWith({ block: "start", behavior: "smooth" }));
  expect(heading).toHaveFocus();

  fireEvent.change(screen.getByLabelText("Judul"), { target: { value: "Kirim laporan" } });
  fireEvent.click(screen.getByRole("button", { name: "Buat tugas" }));
  expect(await screen.findByText("Tanggal deadline wajib diisi")).toBeVisible();
});
