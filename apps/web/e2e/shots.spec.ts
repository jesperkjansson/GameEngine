import { test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { addEntity, chooseRules } from "@gme/core";
import { readRules } from "@gme/rules";
import { start } from "./helpers";
import { sample } from "./sample";

/** Not a test: pictures of every page, in apps/web/shots. `SHOTS=pixel,paper npx playwright test shots` after a build. */
const looks = (process.env["SHOTS"] ?? "").split(",").filter(Boolean);

test.skip(!looks.length, "only when asked for");
for (const styleId of looks.length ? looks : ["none"])
  test(`pictures in ${styleId}`, async ({ page }, info) => {
    test.setTimeout(100_000);
    const read = readRules(JSON.parse(readFileSync("../../packages/rules/src/sets/ironsworn.json", "utf8")));
    if (!read.ok) throw new Error("the rules can't be read");
    const s = sample(), { campaign, id } = addEntity({ ...chooseRules(s, read.rules), styleId }, "hero", "Ada Lund");
    // The rules come a little after the page, so it waits for longer than they take.
    const shot = async (name: string) => { await page.waitForTimeout(1200); await page.screenshot({ path: `shots/${styleId}-${info.project.name}-${name}.png` }); };
    await start(page, campaign);
    await page.goto("/"); await shot("1-first");
    const pages = { "2-story": "", "3-scene": `&scene=${s.ids["ashore"]}`, "4-people": "&tab=people", "5-person": `&tab=people&entity=${s.ids["ingrid"]}`, "6-sheet": `&tab=people&entity=${id}`, "7-rules": "&tab=rules", "8-style": "&tab=style" };
    for (const [name, query] of Object.entries(pages)) { await page.goto(`/c?id=${campaign.id}${query}`); await shot(name); }
    await page.goto("/new"); await shot("9-new");
  });
