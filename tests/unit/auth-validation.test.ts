import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema, resetPasswordSchema } from "@/lib/validation/auth";

describe("auth validation", () => {
  it("accepts valid login payload", () => {
    const result = loginSchema.safeParse({ email: "user@example.com", password: "secret" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid register payload", () => {
    const result = registerSchema.safeParse({
      displayName: "Dimas",
      email: "bad-email",
      password: "short",
      confirmPassword: "mismatch",
      acceptedTerms: false,
    });
    expect(result.success).toBe(false);
  });

  it("rejects mismatched reset password", () => {
    const result = resetPasswordSchema.safeParse({ password: "Password123", confirmPassword: "Password124" });
    expect(result.success).toBe(false);
  });
});
