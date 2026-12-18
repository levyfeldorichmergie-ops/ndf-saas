import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Le package natif better-sqlite3 doit rester côté serveur, sans être empaqueté.
  serverExternalPackages: ["better-sqlite3"],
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
