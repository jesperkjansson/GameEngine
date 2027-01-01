import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Rules } from "@gme/rules";
import { isNarrow, noSidewaysScroll } from "./helpers";
import { sheetFor } from "./sheetFor";

/** The dice fall as told, counted from 0. */
export const falls = (page: Page, ...sides: number[]) =>
  page.evaluate((all) => {
    const real = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = ((into: Uint32Array) => (into instanceof Uint32Array && into.length === 1 && all.length ? ((into[0] = all.shift()!), into) : real(into))) as typeof crypto.getRandomValues;
  }, sides);
const roll = (page: Page) => page.getByRole("dialog");
const result = (page: Page) => roll(page).getByRole("status");

test("from the sheet to a result in two presses", async ({ page }) => {
  await sheetFor(page, "fate", { fight: 2 });
  await falls(page, 2, 2, 0, 1);
  await page.getByRole("button", { name: "Roll a skill: Fight" }).click();
  await roll(page).getByRole("button", { name: "Roll", exact: true }).click();
  await expect(result(page)).toHaveText("Fight +2. Fate dice: plus, plus, minus, blank. +3, Good.");
  await roll(page).getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("region", { name: "Latest rolls" }).getByRole("listitem")).toHaveText([/Ingrid Moe.*Fight \+2.*\+3, Good/]);
});

test("against a difficulty, and again", async ({ page }) => {
  await sheetFor(page, "fate", { fight: 2 });
  await falls(page, 1, 1, 1, 1, 2, 2, 2, 2);
  await page.getByRole("button", { name: "Roll a skill: Fight" }).click();
  await roll(page).getByRole("textbox", { name: "Difficulty or opposition" }).fill("3");
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveText(/\+2, Fair\. Fail\./);
  await expect(roll(page).getByText("Fail", { exact: true })).toBeVisible();
  await roll(page).getByRole("button", { name: "Roll again" }).click();
  await expect(result(page)).toHaveText(/\+6, Fantastic\. Succeed with style\./);
  await roll(page).getByRole("textbox", { name: "Difficulty or opposition" }).fill("many");
  await roll(page).getByRole("button", { name: "Roll again" }).click();
  await expect(roll(page).getByText("Write a number, or leave it empty.")).toBeVisible();
});

test("with nothing to ask it rolls at once", async ({ page }) => {
  const unasked = (r: Rules): Rules => JSON.parse(JSON.stringify(r, (key, value: unknown) => (key === "ask" || key === "results" ? undefined : key === "total" ? "sum({fate-dice}) + {it}" : value))) as Rules;
  await sheetFor(page, "fate", { fight: 2 }, { change: unasked });
  await falls(page, 2, 2, 0, 1, 1, 1, 1, 1);
  await page.getByRole("button", { name: "Roll a skill: Fight" }).click();
  await expect(result(page)).toHaveText(/\+3, Good\.$/);
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveText(/\+2, Fair\.$/);
  await roll(page).getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("region", { name: "Latest rolls" }).getByRole("listitem")).toHaveCount(2);
});

test("the button on the sheet asks what to roll with", async ({ page }) => {
  await sheetFor(page, "fate", { lore: 4 });
  await falls(page, 1, 1, 1, 1);
  await page.getByRole("button", { name: "Roll a skill", exact: true }).click();
  await roll(page).getByLabel("With").selectOption("Lore");
  await roll(page).getByRole("button", { name: "Roll", exact: true }).click();
  await expect(result(page)).toHaveText(/^Lore \+4\..*\+4, Great\./);
});

test("any dice, and too many", async ({ page }) => {
  await sheetFor(page, "empty");
  await falls(page, 3, 1);
  await page.getByRole("button", { name: "Roll dice" }).click();
  await roll(page).getByRole("spinbutton", { name: "How many dice" }).fill("2");
  await roll(page).getByLabel("Kind of die").selectOption("d8");
  await roll(page).getByRole("button", { name: "Roll", exact: true }).click();
  await expect(result(page)).toHaveText("2d8: 4, 2. 6.");
});

test("by keyboard alone, and focus comes back", async ({ page }) => {
  test.skip(isNarrow(page), "no keyboard");
  await sheetFor(page, "fate");
  await page.getByRole("button", { name: "Roll a skill: Will" }).focus();
  await page.keyboard.press("Enter");
  await expect(roll(page).getByRole("button", { name: "Roll", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(result(page)).toHaveText(/^Will 0\./);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Roll a skill: Will" })).toBeFocused();
});

test("twenty rolls are kept, and none when the page is opened again", async ({ page }) => {
  await sheetFor(page, "fate");
  await page.getByRole("button", { name: "Roll a skill: Will" }).click();
  await roll(page).getByRole("button", { name: "Roll", exact: true }).click();
  for (let i = 0; i < 21; i++) await roll(page).getByRole("button", { name: "Roll again" }).click();
  await roll(page).getByRole("button", { name: "Close" }).click();
  const rolls = page.getByRole("region", { name: "Latest rolls" });
  await expect(rolls.getByRole("listitem")).toHaveCount(20);
  await page.reload();
  await expect(page.getByRole("region", { name: "Sheet" })).toBeVisible();
  await expect(rolls).toHaveCount(0);
});

test("a roll fits a small phone and can be read", async ({ page }) => {
  await sheetFor(page, "fate");
  if (isNarrow(page)) await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("button", { name: "Roll a skill: Will" }).click();
  await roll(page).getByRole("button", { name: "Roll", exact: true }).click();
  await expect(result(page)).not.toBeEmpty();
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  await noSidewaysScroll(page);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
});
