import { defineConfig, globalIgnores } from "eslint/config";
import ts from "typescript-eslint";
import hooks from "eslint-plugin-react-hooks";

export default defineConfig([
  globalIgnores(["**/node_modules/**", "**/.next/**", "**/out/**", "**/storybook-static/**", "**/test-results/**", "**/playwright-report/**", "**/next-env.d.ts"]),
  ...ts.configs.recommended,
  hooks.configs.flat["recommended-latest"],
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
]);
