import { gzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import { isNarrow, start } from "./helpers";
import { sample } from "./sample";

/** The most script each page may load, in KB, compressed as a web host would send it. Next and React are 145 of it. */
const LIMITS = { "/": 200, "/credits": 200, "/new": 240, "/c?id=skarv&scene=": 480 };

for (const [path, limit] of Object.entries(LIMITS)) {
  test(`${path} loads at most ${limit} KB of script`, async ({ page, context }) => {
    test.skip(isNarrow(page), "the same scripts");
    const c = sample();
    await start(page, c);
    const fresh = await context.newPage();
    const sizes: Promise<number>[] = [];
    fresh.on("response", (r) => r.request().resourceType() === "script" && sizes.push(r.body().then((b) => gzipSync(b).length)));
    // Pages a link leads to are fetched ahead once all is quiet. That isn't this page's weight.
    await fresh.addInitScript(() => void (window.requestIdleCallback = () => 0));
    await fresh.goto(path.endsWith("=") ? path + c.ids["ashore"] : path, { waitUntil: "networkidle" });
    const kb = Math.round((await Promise.all(sizes)).reduce((a, b) => a + b, 0) / 1024);
    console.log(`${path}: ${kb} KB of ${limit}`);
    expect(kb).toBeGreaterThan(50);
    expect(kb).toBeLessThanOrEqual(limit);
  });
}
