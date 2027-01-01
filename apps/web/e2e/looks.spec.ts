import { globSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { noSidewaysScroll, start } from "./helpers";
import { sheetFor } from "./sheetFor";
import { sample } from "./sample";

const STYLES = globSync(`${import.meta.dirname}/../../../packages/styles/src/*/style.json`).map((f) => JSON.parse(readFileSync(f, "utf8")) as { id: string; name: string });

/** Every look on the page with the most in it: nothing cut off, out of line or hard to read. */
for (const style of STYLES) {
  test(`${style.name} fits the page`, async ({ page }) => {
    const c = sample();
    await start(page, { ...c, styleId: style.id }, `&scene=${c.ids["ashore"]}`);
    await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Washed ashore");
    await page.evaluate(() => document.fonts.ready);
    for (const field of ["Campaign name", "Title"]) {
      // Letters that hang below the line are inside the field.
      const room = await page.getByRole("textbox", { name: field, exact: true }).evaluate((el) => {
        const css = getComputedStyle(el), pen = document.createElement("canvas").getContext("2d")!;
        pen.font = css.font;
        const ink = pen.measureText("Åg");
        const line = parseFloat(css.lineHeight), rest = (line - ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2;
        return { above: rest + ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent + parseFloat(css.paddingTop), below: rest + ink.fontBoundingBoxDescent - ink.actualBoundingBoxDescent + parseFloat(css.paddingBottom) };
      });
      // Half a pixel more than it takes: letters are drawn a little differently on each computer.
      expect(room.above, field).toBeGreaterThanOrEqual(0.5);
      expect(room.below, field).toBeGreaterThanOrEqual(0);
    }
    expect((await page.getByRole("link", { name: "All campaigns" }).boundingBox())!.height).toBeLessThanOrEqual(45);
    await noSidewaysScroll(page);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
  });
}

for (const style of STYLES) {
  test(`${style.name} fits the questions and the map`, async ({ page }) => {
    const answers = { place: ["Saltholm, a harbour"], what: ["The light goes out"], who: ["Ingrid"], clues: ["A burnt letter", "Lamp oil on her sleeve", ""] };
    await page.addInitScript((d) => localStorage.setItem("gme-start", d), JSON.stringify({ method: "mystery", kind: "other", styleId: style.id, answers, rolled: [], mine: {}, name: "" }));
    for (const [q, heading] of [["?kind", "What kind of story is it?"], ["?q=4", "Which three things point there?"], ["?done", "Your story is ready"]] as const) {
      await page.goto(`/new${q}`);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      // Nothing is judged halfway through appearing.
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
      await noSidewaysScroll(page);
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${q} ${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
    }
  });
}

for (const style of STYLES) {
  test(`${style.name} fits a sheet and a roll`, async ({ page }) => {
    await sheetFor(page, "fate", { fight: 2, physical: 1 }, { styleId: style.id });
    await page.evaluate(() => document.fonts.ready);
    const check = async (where: string) => {
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
      await noSidewaysScroll(page);
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${where} ${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
    };
    await check("sheet");
    await page.getByRole("button", { name: "Roll a skill: Fight" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Roll", exact: true }).click();
    await expect(page.getByRole("dialog").getByRole("status")).not.toBeEmpty();
    await check("roll");
  });
}

for (const game of ["ironsworn", "starforged", "blades", "fifth"] as const) {
  test(`${game} fits a small phone, with every list begun`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await sheetFor(page, game, {}, { styleId: "pixel" });
    const sheet = page.getByRole("region", { name: "Sheet" });
    for (const add of await sheet.getByRole("button", { name: /^Add to/ }).all()) await add.click();
    await page.evaluate(() => document.fonts.ready);
    await noSidewaysScroll(page);
    // Nothing reaches outside what holds it.
    expect(await sheet.evaluate((el) => [...el.querySelectorAll("*")].filter((x) => x.getBoundingClientRect().right > innerWidth + 1 && x.getBoundingClientRect().width > 1).map((x) => x.outerHTML.slice(0, 120)))).toEqual([]);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
  });
}
