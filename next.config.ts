import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The embedded local database ships WebAssembly files; keep it out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  images: {
    remotePatterns: [
      // Photos uploaded through the admin panel / custom requests (Vercel Blob)
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  experimental: {
    serverActions: {
      // Custom-cake reference photos are resized in the browser first; this is a safety margin.
      bodySizeLimit: "8mb",
    },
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
