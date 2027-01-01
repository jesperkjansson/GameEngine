import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { isNarrow, newCampaign, noSidewaysScroll, saved, stored } from "./helpers";
import { falls, sheetFor } from "./sheetFor";

const tab = (page: Page, name: string) => page.getByRole("tab", { name }).click();
const sheet = (page: Page) => page.getByRole("region", { name: "Sheet" });
const set = (id: string) => JSON.parse(readFileSync(`../../packages/rules/src/sets/${id}.json`, "utf8")) as Record<string, unknown> & { credits: { notice?: string; changes?: string; author: string; what: string }[] };
const open = (page: Page, text: string) => page.getByLabel("Open someone's rules").setInputFiles({ name: "x.rules.json", mimeType: "application/json", buffer: Buffer.from(text) });
async function download(page: Page, press: () => Promise<void>) {
  const [file] = await Promise.all([page.waitForEvent("download"), press()]);
  return { name: file.suggestedFilename(), text: readFileSync(await file.path(), "utf8") };
}

test("a sixth game, made by following the guide", async ({ page }) => {
  // Each step is one in docs/making-rules.md, in the same words.
  await newCampaign(page);
  await tab(page, "Rules");
  await page.getByRole("button", { name: /^Empty sheet/ }).click();
  await page.getByRole("button", { name: "Add a hero" }).click();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Ada");
  await sheet(page).getByRole("button", { name: "Change the sheet" }).click();
  const field = (name: string) => sheet(page).getByRole("textbox", { name, exact: true });
  const formula = async (name: string, text: string) => { await sheet(page).getByRole("combobox", { name, exact: true }).last().fill(text); await page.keyboard.press("Escape"); };
  async function add(to: string, type: string, name: string) {
    await sheet(page).getByRole("button", { name: to, exact: true }).click();
    await page.getByRole("menuitem", { name: type, exact: true }).click();
    await field("Name").first().fill(name);
  }
  await field("Heading").fill("Strengths");
  for (const name of ["Hands", "Wits"]) {
    await add("Add to Strengths", "A number", name);
    await field("Least").fill("0");
    await formula("Most", "3");
  }
  await add("Add to Strengths", "A track of boxes", "Breath");
  await formula("How many", "4 + Hands");
  await field("To start with").fill("4");
  await add("Add to Strengths", "A roll of dice", "Try it");
  for (const name of ["Hands", "Wits"]) await sheet(page).getByRole("checkbox", { name, exact: true }).check();
  await formula("How many dice", "It + 1");
  await formula("Total", "highest(Dice)");
  const results = sheet(page).getByRole("group", { name: "What it means: the first that's true" });
  for (const [name, when, kind] of [["You do it", "Total = 6", "Good"], ["You do it, and it costs you", "Total >= 4", "Mixed"], ["The tide takes it", "1", "Bad"]] as const) {
    await results.getByRole("button", { name: "Add a result" }).click();
    await results.getByRole("textbox", { name: "Name" }).last().fill(name);
    await results.getByRole("combobox", { name: "When" }).last().fill(when);
    await page.keyboard.press("Escape");
    await results.getByLabel("Is it good?").last().selectOption(kind);
  }
  await sheet(page).getByRole("button", { name: "More about Roll dice" }).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await sheet(page).getByRole("button", { name: "Done" }).first().click();

  await sheet(page).getByRole("spinbutton", { name: "Hands" }).fill("2");
  await expect(sheet(page).getByRole("slider", { name: "Breath" })).toHaveAttribute("aria-valuetext", "4 of 6");
  await falls(page, 1, 4, 2);
  await sheet(page).getByRole("button", { name: "Try it: Hands" }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText("Hands 2. Dice: 2, 5, 3. 5. You do it, and it costs you.");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();

  // Saved with a name on it, and opened by someone else.
  await tab(page, "Rules");
  await page.getByRole("button", { name: "Save these rules to a file" }).click();
  const sign = page.getByRole("dialog");
  await sign.getByLabel("What the game is called").fill("Low Tide");
  await sign.getByRole("button", { name: "Save", exact: true }).click();
  await expect(sign.getByLabel("Your name, or what you go by")).toHaveAccessibleDescription("This is needed.");
  await sign.getByLabel("Your name, or what you go by").fill("Ada");
  const file = await download(page, () => sign.getByRole("button", { name: "Save", exact: true }).click());
  expect(file.name).toBe("low-tide.rules.json");
  await newCampaign(page, "Another");
  await tab(page, "Rules");
  await open(page, file.text);
  await expect(page.getByRole("button", { name: /^Low Tide.*Ada, CC BY 4\.0.*Chosen/ })).toBeVisible();
  await page.getByRole("button", { name: "Add a hero" }).click();
  await expect(sheet(page).getByRole("button", { name: "Try it: Wits" })).toBeVisible();
});

test("a file that can't be used says why, and changes nothing", async ({ page }) => {
  await newCampaign(page);
  await tab(page, "Rules");
  const fate = set("fate"), before = (await stored(page))[0];
  for (const [text, says] of [
    ["{", "This file can't be read."],
    [JSON.stringify({ ...fate, sheets: [] }), "This file can't be read."],
    [JSON.stringify(before), "This isn't a file with rules."],
    [JSON.stringify({ ...fate, version: 2 }), "These rules were made with a newer version"],
    [JSON.stringify({ ...fate, licence: "" }), "The file doesn't say who made the rules"],
    [JSON.stringify({ ...fate, about: "x".repeat(2_000_000) }), "The file is too large"],
  ] as const) {
    await open(page, text);
    await expect(page.getByRole("alert").filter({ hasText: says })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: /^No rules.*Chosen/ })).toBeVisible();
  expect((await stored(page))[0]).toEqual(before);
});

test("ours are saved as they are, and changed ones keep the names of their makers", async ({ page }) => {
  await sheetFor(page, "ironsworn", {}, { change: (r) => ({ ...r, name: "Irons" }) });
  await tab(page, "Rules");
  await page.getByRole("button", { name: "Save these rules to a file" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await noSidewaysScroll(page);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id).filter((id) => !["landmark-one-main", "page-has-heading-one"].includes(id))).toEqual([]);
  await page.getByLabel("Your name, or what you go by").fill("Bo");
  const changed = await download(page, () => page.getByRole("dialog").getByRole("button", { name: "Save", exact: true }).click());
  expect((JSON.parse(changed.text) as ReturnType<typeof set>).credits.map((c) => c.author)).toEqual(["Shawn Tomkin", "Bo"]);
  await expect(page.getByText("This work is based on Ironsworn (found at")).toBeVisible();
  await page.getByRole("button", { name: /^Fate Condensed/ }).click();
  await expect(page.getByRole("heading", { name: "Fate Condensed" }).last()).toBeVisible();
  const ours = await download(page, () => page.getByRole("button", { name: "Save these rules to a file" }).click());
  expect(JSON.parse(ours.text)).toEqual(set("fate"));
});

test("one with something that doesn't add up is opened, and says what", async ({ page }) => {
  await newCampaign(page);
  await tab(page, "Rules");
  await open(page, JSON.stringify(set("ironsworn")).replace("{momentum} <", "{moment} <"));
  await expect(page.getByRole("alert").filter({ hasText: "something in them doesn't add up" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Chosen/ })).toHaveCount(1);
  await saved(page);
  if (isNarrow(page)) await noSidewaysScroll(page);
});

test("the credits have each maker's own words", async ({ page }) => {
  await page.goto("/credits");
  for (const id of ["fate", "ironsworn", "starforged", "blades", "fifth"])
    for (const c of set(id).credits) {
      expect(c.notice).toBeTruthy();
      await expect(page.getByText(c.notice!).first()).toBeVisible();
      await expect(page.getByText(c.changes!).first()).toBeVisible();
    }
});
