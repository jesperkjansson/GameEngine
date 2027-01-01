import optimizeLocales from "@react-aria/optimize-locales-plugin";
import type { NextConfig } from "next";

const config: NextConfig = {
  // Plain files: campaigns live in the browser, so there is nothing for a server to do.
  output: "export",
  transpilePackages: ["@gme/core", "@gme/rules", "@gme/starts", "@gme/styles", "@gme/ui"],
  // A page takes only the components it uses, not all that the library's index names.
  experimental: { optimizePackageImports: ["@gme/ui", "@gme/core", "@gme/rules"] },
  // React Aria brings its own few words in 34 languages. Add one here when lib/messages gets it.
  turbopack: { rules: optimizeLocales.turbopack({ locales: ["en-US"] }).rules },
};
export default config;
