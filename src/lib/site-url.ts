/** Optional production site URL. No fake domains; canonical/sitemap activate when set. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") || undefined;

/** Conditional canonical helper. `path` starts with `/`. */
export function canonicalFor(path: string): { canonical: string } | undefined {
  if (!SITE_URL) return undefined;
  return { canonical: `${SITE_URL}${path === "/" ? "" : path}` };
}
