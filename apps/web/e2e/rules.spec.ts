import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { sheetOf } from "@gme/core";
import { isNarrow, newCampaign, noSidewaysScroll, saved, stored } from "./helpers";

const tab = (page: Page, name: string) => page.getByRole("tab", { name }).click();
const sheet = (page: Page) => page.getByRole("region", { name: "Sheet" });
const number = (page: Page, name: string) => sheet(page).getByRole("spinbutton", { name, exact: true });

async function withRules(page: Page, game: string) {
  await newCampaign(page);
  await tab(page, "Rules");
  await page.getByRole("button", { name: new RegExp(`^${game}`) }).click();
  await expect(page.getByRole("button", { name: new RegExp(`^${game}`) })).toContainText("Chosen");
}
async function add(page: Page, kind: string, name: string) {
  await tab(page, "People and places");
  // On a phone the list is behind whoever is open.
  const close = page.getByRole("button", { name: "Close", exact: true });
  if (isNarrow(page) && (await close.isVisible())) await close.click();
  await page.getByRole("button", { name: `Add a ${kind}` }).click();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(name);
}

test("a campaign without rules shows no trace of sheets", async ({ page }) => {
  await newCampaign(page);
  await add(page, "hero", "Ada");
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /sheet/ })).toHaveCount(0);
});

test("Fate: chosen, filled in, kept, and taken back", async ({ page }) => {
  await withRules(page, "Fate Condensed");
  await expect(page.getByText("This work is based on Fate Condensed")).toBeVisible();
  await page.getByRole("button", { name: "Add a hero" }).click();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Ada");

  await sheet(page).getByRole("textbox", { name: "High concept" }).fill("Keeper of a light nobody asked for");
  await number(page, "Physique").fill("3");
  await expect(number(page, "Physique")).toHaveAttribute("aria-valuetext", "+3, Good");
  const stress = sheet(page).getByRole("slider", { name: "Physical stress" });
  await expect(stress).toHaveAttribute("aria-valuemax", "6");
  await stress.locator("[data-box]").nth(1).click();
  await expect(stress).toHaveAttribute("aria-valuetext", "2 of 6");
  await sheet(page).getByRole("button", { name: "Add to Stunts" }).click();
  const stunt = sheet(page).getByRole("group", { name: "Stunts" }).getByRole("textbox");
  await expect(stunt).toBeFocused();
  await stunt.fill("Sees in the dark");
  await sheet(page).getByRole("button", { name: "Add to Stunts" }).click();
  await sheet(page).getByRole("button", { name: "Remove Sees in the dark" }).click();
  await expect(stunt).toHaveCount(1);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(stunt).toHaveCount(2);

  await saved(page);
  await page.reload();
  await expect(number(page, "Physique")).toHaveValue("+3");
  await expect(sheet(page).getByRole("textbox", { name: "High concept" })).toHaveValue("Keeper of a light nobody asked for");
  await expect(stress).toHaveAttribute("aria-valuetext", "2 of 6");

  await tab(page, "Rules");
  await page.getByRole("button", { name: /^No rules/ }).click();
  await tab(page, "People and places");
  await expect(sheet(page)).toHaveCount(0);
  await tab(page, "Rules");
  await page.getByRole("button", { name: /^Fate Condensed/ }).click();
  await tab(page, "People and places");
  await expect(number(page, "Physique")).toHaveValue("+3");
});

test("anyone may have a sheet, and lose it again", async ({ page }) => {
  await withRules(page, "Fate Condensed");
  await add(page, "person", "Olav");
  await expect(sheet(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Give a sheet: Character" }).click();
  await number(page, "Will").fill("4");
  await page.getByRole("button", { name: "Take the sheet away" }).click();
  await expect(sheet(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Give a sheet: Character" }).click();
  await expect(number(page, "Will")).toHaveValue("+4");
  await saved(page);
  const c = (await stored(page))[0]!;
  expect(sheetOf(c, Object.keys(c.entities)[0])!.values["will"]).toBe(4);
  await add(page, "clue", "A burnt letter");
  await expect(page.getByRole("button", { name: /^Give a sheet/ })).toHaveCount(0);
});

test("by keyboard alone", async ({ page }) => {
  test.skip(isNarrow(page), "no keyboard");
  await withRules(page, "Fate Condensed");
  await add(page, "hero", "Ada");
  await sheet(page).getByRole("textbox", { name: "Another free aspect" }).focus();
  await page.keyboard.press("Tab");
  // From one skill to the next: the small buttons are only for a pointer. Each skill has a die after it.
  await expect(number(page, "Academics")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(number(page, "Academics")).toHaveValue("+1");
});

test("the Rules tab and a sheet: nothing sideways, nothing unreadable", async ({ page }) => {
  await withRules(page, "Fate Condensed");
  const faults = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`);
  expect(await faults()).toEqual([]);
  await add(page, "hero", "Ada");
  if (isNarrow(page)) await page.setViewportSize({ width: 320, height: 640 });
  await sheet(page).getByRole("button", { name: "Add to Stunts" }).click();
  await noSidewaysScroll(page);
  expect(await faults()).toEqual([]);
});

test("the sheet is there without a network, once the page has been open", async ({ page, context }) => {
  await withRules(page, "Fate Condensed");
  await page.waitForTimeout(1500);
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await add(page, "hero", "Ada");
  await expect(number(page, "Physique")).toBeVisible();
});
