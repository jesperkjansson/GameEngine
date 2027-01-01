import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "core", include: ["packages/core/src/**/*.test.ts"] } },
      { test: { name: "styles", include: ["packages/styles/src/**/*.test.ts"] } },
    ],
  },
});
