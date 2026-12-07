import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

const PUBLIC_PATHS = ["/", "/privacy", "/terms", "/support", "/breathe"] as const;

/**
 * Only public pages are indexable. Without a real `NEXT_PUBLIC_SITE_URL`
 * domain, the sitemap renders no entries rather than inventing a domain.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_URL) return [];
  const lastModified = new Date();
  return PUBLIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path === "/support" ? 0.6 : 0.4,
  }));
}
