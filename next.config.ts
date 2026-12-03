import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep node:sqlite external on server bundles
  serverExternalPackages: ["node:sqlite"],
};

export default nextConfig;
