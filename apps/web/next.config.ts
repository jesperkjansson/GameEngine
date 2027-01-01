import type { NextConfig } from "next";

// Plain files: campaigns live in the browser, so there is nothing for a server to do.
const config: NextConfig = {
  output: "export",
  transpilePackages: ["@gme/core", "@gme/styles", "@gme/ui"],
  reactCompiler: false,
};
export default config;
