import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  // PGlite (lokal database) laster egne wasm-filer og skal ikke pakkes av bundleren.
  serverExternalPackages: ["@electric-sql/pglite"],
  partialPrefetching: true,
  // Innstillinger er fjernet: gamle bokmerker havner i Stillinger.
  redirects: async () => [{ source: "/settings", destination: "/feed", permanent: false }],
  turbopack: {
    // Det finnes en package-lock.json i hjemmemappen; pek Turbopack på prosjektet.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
