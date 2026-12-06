import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Lets a tunnel (ngrok) reach the dev server's assets and live reload.
  allowedDevOrigins: ["*.ngrok-free.app"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
