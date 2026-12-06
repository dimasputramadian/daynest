import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Semua aset lokal dari public/; tidak ada remote image yang digunakan.
};

export default nextConfig;
