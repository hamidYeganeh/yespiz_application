import type { NextConfig } from "next";

const website = process.env.NEXT_PUBLIC_YESPIZ_TARGET === "website";
const development = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  output: development && website ? undefined : "export",
  distDir: website ? (development ? ".next-web" : "out-web") : ".next",
  devIndicators: false,
  images: { unoptimized: true },
  trailingSlash: true,
  turbopack: {
    resolveAlias: {
      "next-intl/config": "./src/i18n/request.ts",
      "@/shell": website ? "./src/app/components/website.tsx" : "./src/shell.tsx",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
