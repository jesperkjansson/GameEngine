import { expect, test, type Page } from "@playwright/test";
import { isNarrow, noSidewaysScroll, saved, start, stored } from "./helpers";
import { sample } from "./sample";

const c = sample();
const people = (page: Page) => page.getByRole("region", { name: "Everyone and everything" });
const about = (page: Page) => page.getByRole("region", { name: "About" });
const text = (page: Page) => page.getByRole("textbox", { name: "What happens" });

test("people: listed by kind, renamed everywhere, and gone without a hole", async ({ page }) => {
  await start(page, c, "&tab=people");
  await expect(people(page).getByRole("heading")).toHaveText(["Heroes", "People", "Places", "Items", "Groups", "Clues", "Handouts"]);
  await noSidewaysScroll(page);
  await people(page).getByRole("button", { name: /^Ingrid Moe/ }).click();
  const scenes = about(page).getByRole("list", { name: "Named in" });
  await expect(scenes.getByRole("listitem")).toHaveText([/The dark tower/, /The lamp room/]);
  await about(page).getByRole("textbox", { name: "Name" }).fill("Ingrid Skarv");
  await noSidewaysScroll(page);
  await scenes.getByRole("button", { name: /The lamp room/ }).click();
  await expect(text(page)).toContainText("Ingrid Skarv tells the truth");

  // Her name in the text leads back to her.
  await text(page).getByText("Ingrid Skarv").click();
  await about(page).getByRole("button", { name: "Delete Ingrid Skarv" }).click();
  await expect(people(page).getByRole("button", { name: /^Ingrid/ })).toHaveCount(0);
  await saved(page);
  const now = (await stored(page))[0]!;
  expect(Object.values(now.entities).map((e) => e.name)).not.toContain("Ingrid Skarv");
  const lamp = JSON.stringify(now.scenes[c.ids["lamp"]!]!.body);
  expect(lamp).toContain("Ingrid Skarv");
  expect(lamp).not.toContain("mention");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(people(page).getByRole("button", { name: /^Ingrid Skarv/ })).toBeVisible();
});

test("add a place and write about it, naming someone", async ({ page }) => {
  await start(page, c, "&tab=people");
  await people(page).getByRole("button", { name: "Add a place" }).click();
  await expect(about(page).getByRole("textbox", { name: "Name" })).toBeFocused();
  await page.keyboard.type("The reef");
  await about(page).getByRole("textbox", { name: "More about them" }).click();
  await page.keyboard.type("Where @Nils");
  await page.getByRole("option", { name: "Nils Sjögren" }).click();
  await page.keyboard.type("waits.");
  await saved(page);
  const reef = Object.values((await stored(page))[0]!.entities).find((e) => e.name === "The reef")!;
  expect(reef.kind).toBe("place");
  expect(JSON.stringify(reef.body)).toContain(c.ids["nils"]!);
  await about(page).getByRole("combobox", { name: "What it is" }).selectOption("Clue");
  await expect.poll(async () => (await stored(page))[0]!.entities[reef.id]!.kind).toBe("clue");
});

test("an empty text says what it's for, until something is written", async ({ page }) => {
  await start(page, c, `&tab=people&entity=${c.ids["ingrid"]}`);
  const empty = page.locator("[data-empty^='What you know about them']");
  await expect(empty).toBeVisible();
  await about(page).getByRole("textbox", { name: "More about them" }).click();
  await page.keyboard.type("x");
  await expect(empty).toHaveCount(0);
});

test("search finds a word inside a scene and opens it", async ({ page }) => {
  await start(page, c);
  if (isNarrow(page)) await page.getByRole("button", { name: "Search", exact: true }).click();
  else await page.keyboard.press("Control+k");
  const box = page.getByRole("dialog", { name: "Search" });
  await expect(box.getByRole("textbox")).toBeFocused();
  await page.keyboard.type("LANTERN closer");
  await expect(box.getByRole("button", { name: /Washed ashore/ })).toContainText("A lantern swings closer");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Washed ashore");
  await expect(box).toBeHidden();

  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(box.getByRole("textbox")).toBeFocused();
  await page.keyboard.type("sjogren");
  await page.keyboard.press("ArrowDown");
  await expect(box.getByRole("button", { name: /^Nils Sjögren/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(about(page).getByRole("textbox", { name: "Name" })).toHaveValue("Nils Sjögren");

  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(box.getByRole("textbox")).toBeFocused();
  await page.keyboard.type("dragon");
  await expect(box.getByText("Nothing found.")).toBeVisible();
});

test("loose ideas are written down, and become scenes", async ({ page }) => {
  await start(page, c);
  const ideas = page.getByRole("region", { name: "Loose ideas" });
  await expect(ideas.getByRole("textbox", { name: "Idea 1" })).toHaveValue("The bell that rings twice");
  await ideas.getByRole("textbox", { name: "Add an idea" }).fill("A map with one island too many");
  await page.keyboard.press("Enter");
  await expect(ideas.getByRole("textbox", { name: "Idea 2" })).toHaveValue("A map with one island too many");
  await expect(ideas.getByRole("textbox", { name: "Add an idea" })).toHaveValue("");
  await ideas.getByRole("button", { name: "More about The bell that rings twice" }).click();
  await page.getByRole("menuitem", { name: "Make it a scene" }).click();
  await expect(ideas.getByRole("textbox", { name: "Idea 2" })).toHaveCount(0);
  await saved(page);
  const now = (await stored(page))[0]!;
  const last = now.chapters.at(-1)!.sceneIds.at(-1)!;
  expect(now.scenes[last]!.title).toBe("The bell that rings twice");
});
