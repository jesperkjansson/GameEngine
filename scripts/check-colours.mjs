// Only styles hold colours. This refuses one written into a component or the app.
import { globSync, readFileSync } from "node:fs";

const COLOUR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|:\s*(?:white|black|red|green|blue|gr[ae]y|yellow|orange|silver)\b(?=\s*[;,"'])/gi;
const files = globSync(["packages/ui/src/**/*.{ts,tsx,css}", "apps/web/{app,components,lib}/**/*.{ts,tsx,css}"]).filter((f) => !/\.test\.tsx?$/.test(f));

let found = 0;
for (const file of files) {
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    for (const [colour] of line.matchAll(COLOUR)) {
      found++;
      console.error(`${file}:${i + 1}  ${colour.trim()}  belongs in a style; use one of the --gme- values`);
    }
  });
}
if (found) process.exit(1);
console.log(`No colours outside the styles (${files.length} files).`);
