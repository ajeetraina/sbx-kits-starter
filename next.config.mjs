/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // The Initializr is fully client-side (no API routes, no server rendering), so
  // it builds to a static site under `out/` — deployable to any static host
  // (Cloudflare Pages, GitHub Pages, S3, ...). Cloudflare Pages build settings:
  //   Build command:        npm run build
  //   Build output dir:     out
  output: "export",

  // Static export has no Image Optimization server; the app uses no next/image,
  // but this keeps the export safe if one is added later.
  images: { unoptimized: true },

  // Serve each route as a folder/index.html so static hosts resolve clean URLs.
  trailingSlash: true,
};

export default nextConfig;
