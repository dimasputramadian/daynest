import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms", "/support", "/breathe", "/images/og-image.png", "/brand/logo.svg"],
        disallow: [
          "/admin",
          "/api/",
          "/settings",
          "/feedback",
          "/today",
          "/tasks",
          "/focus",
          "/journal",
          "/calendar",
          "/review",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/offline",
        ],
      },
    ],
    // Only advertise a sitemap when a real domain is configured. No fake domains.
    sitemap: SITE_URL ? `${SITE_URL}/sitemap.xml` : undefined,
  };
}
