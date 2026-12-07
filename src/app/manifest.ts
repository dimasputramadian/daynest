import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daynest",
    short_name: "Daynest",
    description:
      "Ruang tenang untuk merencanakan hari, menjaga fokus, dan berhenti tanpa rasa bersalah.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    background_color: "#F7F6F0",
    theme_color: "#354839",
    lang: "id",
    categories: ["productivity", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
