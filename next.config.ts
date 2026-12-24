import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  serverExternalPackages: ["mongodb"],
  images: {
    // Listing images come from arbitrary seller-provided URLs, so we skip
    // Next's optimizer domain allow-list. Images are still lazy-loaded.
    unoptimized: true,
  },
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
