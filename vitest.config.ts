import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const ARIA = ["Button", "FieldError", "Input", "Label", "Menu", "Popover", "Tabs", "TextArea", "TextField"];

/** Every story, once in each style. The pixel round is on a phone with a touch screen. */
const stories = (style: string, phone: boolean) => ({
  extends: true as const,
  // Found one by one during the run, these would reload the page under the tests.
  optimizeDeps: { include: ["react", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime", "react-aria", "zod/mini", ...ARIA.map((part) => `react-aria-components/${part}`)] },
  plugins: [storybookTest({ configDir: `${import.meta.dirname}/packages/ui/.storybook` })],
  test: {
    name: `ui-${style}`,
    env: { VITE_GME_STYLE: style },
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({ contextOptions: phone ? { hasTouch: true, isMobile: true } : {} }),
      instances: [{ browser: "chromium" as const, viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 } }],
    },
  },
});

export default defineConfig({
  test: {
    projects: [
      { test: { name: "core", include: ["packages/core/src/**/*.test.ts"] } },
      { test: { name: "rules", include: ["packages/rules/src/**/*.test.ts"] } },
      { test: { name: "styles", include: ["packages/styles/src/**/*.test.ts"] } },
      { test: { name: "starts", include: ["packages/starts/src/**/*.test.ts"] } },
      { test: { name: "web", include: ["apps/web/lib/**/*.test.ts"] } },
      stories("paper", false),
      stories("pixel", true),
      // The other looks, when asked for: GME_LOOKS=map,star npx vitest run --project "look-*"
      ...(process.env["GME_LOOKS"]?.split(",") ?? []).map((style) => { const s = stories(style, false); return { ...s, test: { ...s.test, name: `look-${style}` } }; }),
    ],
  },
});
