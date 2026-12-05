export function getSafeNextPath(value: string | null | undefined, fallback = "/today") {
  if (!value) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//")) return fallback;
  if (value.includes("\\")) return fallback;
  // Disallow protocol-like patterns and control chars.
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
