import { globSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { noSidewaysScroll, start } from "./helpers";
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
      expect(room.above, field).toBeGreaterThanOrEqual(0);
      expect(room.below, field).toBeGreaterThanOrEqual(0);
    }
    expect((await page.getByRole("link", { name: "All campaigns" }).boundingBox())!.height).toBeLessThanOrEqual(45);
    await noSidewaysScroll(page);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
  });
}
