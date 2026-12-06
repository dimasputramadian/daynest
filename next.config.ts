import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Semua aset lokal dari public/; tidak ada remote image yang digunakan.
  images: {
    // WebP source assets are already compressed; serve WebP variants and cache them long-term.
    formats: ["image/webp"],
    minimumCacheTTL: 2592000,
  },
};

export default nextConfig;
