import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { isNarrow, noSidewaysScroll, start } from "./helpers";
import { sample } from "./sample";

const c = sample();
/** Behind an open dialog the page is hidden from screen readers, its heading and landmark with it. */
const BEHIND = ["landmark-one-main", "page-has-heading-one"];
/** The names scroll along with the arrow keys, pressed in the text, where the cursor stays. */
const NAMES = ["scrollable-region-focusable"];
async function check(page: Page, except: string[] = []) {
  await noSidewaysScroll(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).disableRules(except).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).slice(0, 3).join(" | ")}`)).toEqual([]);
}

test("the list and the credits", async ({ page }) => {
  await page.goto("/credits");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await check(page);
  await start(page, c);
  await page.goto("/");
  await expect(page.getByRole("button", { name: /^The Skarv light/ })).toBeVisible();
  await check(page);
  await page.goto("/new");
  await page.getByRole("button", { name: "Start empty" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("x");
  await page.waitForTimeout(250);
  await check(page, BEHIND);
});

for (const styleId of ["paper", "pixel"]) {
  test(`every part of a campaign, in ${styleId}`, async ({ page }) => {
    test.slow();
    await start(page, { ...c, styleId });
    const at = (query: string) => page.goto(`/c?id=${c.id}${query}`);
    await expect(page.getByRole("region", { name: "Outline" })).toBeVisible();
    await check(page);
    if (isNarrow(page)) await page.getByRole("button", { name: "Board" }).click();
    await expect(page.getByRole("group", { name: "Light again" })).toBeVisible();
    await check(page);
    await at(`&scene=${c.ids["ashore"]}`);
    await expect(page.getByRole("textbox", { name: "What happens" })).toBeVisible();
    await check(page);
    await page.getByRole("textbox", { name: "What happens" }).click();
    await page.keyboard.type(" @Ing");
    await expect(page.getByRole("option").first()).toBeVisible();
    await check(page, NAMES);
    await at("&tab=people");
    await expect(page.getByRole("heading", { name: "Handouts" })).toBeVisible();
    await check(page);
    await at(`&tab=people&entity=${c.ids["ingrid"]}`);
    await expect(page.getByRole("textbox", { name: "More about them" })).toBeVisible();
    await check(page);
    await at("&tab=style");
    await expect(page.getByRole("button", { name: /^Pixel/ })).toBeVisible();
    await check(page);
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByRole("dialog").getByRole("textbox")).toBeFocused();
    await page.keyboard.type("light");
    await page.waitForTimeout(250);
    await check(page, BEHIND);
  });
}

test("nothing moves for those who ask for stillness", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, c);
  expect(await page.locator("[data-style]").first().evaluate((el) => getComputedStyle(el).getPropertyValue("--gme-time"))).toMatch(/^0m?s$/);
});
