import { describe, expect, it } from "vitest";
import { getSafeNextPath } from "@/lib/auth/redirect";

describe("getSafeNextPath", () => {
  it("allows internal paths", () => {
    expect(getSafeNextPath("/today")).toBe("/today");
    expect(getSafeNextPath("/tasks?tab=inbox")).toBe("/tasks?tab=inbox");
  });

  it("rejects external or unsafe paths", () => {
    expect(getSafeNextPath("https://evil.com")).toBe("/today");
    expect(getSafeNextPath("//evil.com")).toBe("/today");
    expect(getSafeNextPath("\\\\evil.com")).toBe("/today");
    expect(getSafeNextPath("")).toBe("/today");
    expect(getSafeNextPath(null)).toBe("/today");
  });
});
