import { expect, test } from "@playwright/test";
import { addEntity, addScene, newCampaign as make } from "@gme/core";
import { isNarrow, newCampaign, noSidewaysScroll, saved, start, stored } from "./helpers";

test("write scenes without touching the mouse", async ({ page }) => {
  test.skip(isNarrow(page), "a phone has no keyboard of its own");
  await newCampaign(page);
  const outline = page.getByRole("region", { name: "Outline" });
  await outline.getByRole("textbox", { name: "Scene 1" }).focus();
  await page.keyboard.type("Washed ashore");
  await page.keyboard.press("Enter");
  await expect(outline.getByRole("textbox", { name: "Scene 2" })).toBeFocused();
  await page.keyboard.type("The dark tower");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Low tide");
  await page.keyboard.press("ArrowUp");
  await expect(outline.getByRole("textbox", { name: "Scene 2" })).toBeFocused();
  await page.keyboard.press("Alt+ArrowUp");
  await expect(outline.getByRole("textbox", { name: "Scene 1" })).toHaveValue("The dark tower");
  await expect(outline.getByRole("textbox", { name: "Scene 1" })).toBeFocused();
  await saved(page);

  // An empty line goes away the way it came.
  await outline.getByRole("textbox", { name: "Scene 3" }).focus();
  await page.keyboard.press("Enter");
  await expect(outline.getByRole("textbox", { name: "Scene 4" })).toBeFocused();
  await page.keyboard.press("Backspace");
  await expect(outline.getByRole("textbox", { name: "Scene 4" })).toHaveCount(0);
  await expect(outline.getByRole("textbox", { name: "Scene 3" })).toBeFocused();

  // To another chapter.
  await outline.getByRole("button", { name: "Add a chapter" }).click();
  await expect(outline.getByRole("textbox", { name: "Chapter 2" })).toBeFocused();
  await page.keyboard.type("The storm");
  await outline.getByRole("textbox", { name: "Scene 3" }).focus();
  await page.keyboard.press("Alt+ArrowDown");
  await saved(page);
  const c = (await stored(page))[0]!;
  expect(c.chapters.map((x) => x.sceneIds.map((id) => c.scenes[id]!.title))).toEqual([["The dark tower", "Washed ashore"], ["Low tide"]]);

  const step = () => page.keyboard.press("Control+z");
  await step();
  await expect.poll(async () => (await stored(page))[0]!.chapters[1]!.sceneIds.length).toBe(0);
  for (let i = 0; i < 12; i++) await step();
  await expect(outline.getByRole("textbox", { name: /^Scene/ })).toHaveCount(1);
  for (let i = 0; i < 14; i++) await page.keyboard.press("Control+Shift+z");
  await saved(page);
  const again = (await stored(page))[0]!;
  expect(again.chapters).toEqual(c.chapters);
  expect(again.scenes).toEqual(c.scenes);
});

test("write in a scene: names, secrets, and where it leads", async ({ page }) => {
  let c = make("Skarv");
  const first = c.chapters[0]!.sceneIds[0]!;
  c.scenes[first]!.title = "Washed ashore";
  const two = addScene(c, "", { title: "The dark tower" });
  c = addEntity(two.campaign, "place", "Ingeborg's boathouse").campaign;
  await start(page, c, `&scene=${first}`);
  const scene = page.getByRole("region", { name: "Scene", exact: true });
  const text = scene.getByRole("textbox", { name: "What happens" });
  const people = scene.getByRole("list", { name: "In this scene" });

  await text.click();
  await page.keyboard.type("Salt and smoke. @Ing");
  await expect(page.getByRole("option", { name: "Ingeborg's boathouse" })).toBeVisible();
  await page.keyboard.type("rid");
  await expect(page.getByRole("option", { name: "Ingeborg's boathouse" })).toHaveCount(0);
  await page.getByRole("option", { name: "New person: Ingrid" }).click();
  await expect(people.getByRole("button", { name: /Ingrid/ })).toBeVisible();
  await page.keyboard.type("waits. @inge");
  await expect(page.getByRole("option", { name: "Ingeborg's boathouse" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(people.getByRole("listitem")).toHaveCount(2);

  await page.keyboard.press("Enter");
  await page.keyboard.type("She put the light out herself.");
  const secret = scene.getByRole("button", { name: "Only I can see this" });
  await secret.click();
  await expect(secret).toHaveAttribute("aria-pressed", "true");
  const box = text.getByRole("group", { name: "Only you can see this" });
  await expect(box).toHaveText("She put the light out herself.");
  await expect(text).toContainText("Salt and smoke. Ingrid waits. Ingeborg's boathouse");

  await scene.getByRole("combobox", { name: "Leads to" }).selectOption({ label: "The dark tower" });
  const when = scene.getByRole("textbox", { name: "When they go to The dark tower" });
  await expect(when).toBeFocused();
  await page.keyboard.type("if they search the beach");
  await noSidewaysScroll(page);
  await saved(page);

  await page.reload();
  await expect(box).toHaveText("She put the light out herself.");
  await expect(when).toHaveValue("if they search the beach");
  await expect(people.getByRole("listitem")).toHaveCount(2);

  // The arrow leads there, and Back leads here again.
  await scene.getByRole("button", { name: "Open The dark tower" }).click();
  await expect(scene.getByRole("textbox", { name: "Title" })).toHaveValue("The dark tower");
  await page.goBack();
  await expect(scene.getByRole("textbox", { name: "Title" })).toHaveValue("Washed ashore");
});

test("undo while writing keeps the cursor where it was", async ({ page }) => {
  test.skip(isNarrow(page));
  const c = make("Skarv");
  await start(page, c, `&scene=${c.chapters[0]!.sceneIds[0]!}`);
  const text = page.getByRole("textbox", { name: "What happens" });
  await text.click();
  await page.keyboard.type("One.");
  await page.waitForTimeout(1100);
  await page.keyboard.type(" Two.");
  await page.waitForTimeout(1100);
  await page.keyboard.type(" Three.");
  await page.keyboard.press("Control+z");
  await expect(text).toHaveText("One. Two.");
  await page.keyboard.type(" Four.");
  await expect(text).toHaveText("One. Two. Four.");
});

test("on a phone the outline comes first, and a scene fills the screen", async ({ page }) => {
  test.skip(!isNarrow(page));
  await newCampaign(page);
  await expect(page.getByRole("region", { name: "Outline" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Board" })).toBeHidden();
  await page.getByRole("button", { name: "Add a scene" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill("Low tide");
  await expect(page.getByRole("region", { name: "Outline" })).toBeHidden();
  await page.getByRole("button", { name: "Close the scene" }).click();
  await page.getByRole("button", { name: /^Low tide/ }).click();
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Low tide");
  await noSidewaysScroll(page);
});

test("moving and deleting from the scene's menu", async ({ page }) => {
  let c = make("Skarv");
  c = addScene(c, "", { title: "Low tide" }).campaign;
  c.chapters.push({ id: "two", title: "The storm", sceneIds: [] });
  await start(page, c);
  const menu = page.getByRole("button", { name: "More about Low tide" });
  await menu.click();
  await page.getByRole("menuitem", { name: "Move to The storm" }).click();
  await expect.poll(async () => (await stored(page))[0]!.chapters.map((x) => x.sceneIds.length)).toEqual([1, 1]);
  await menu.click();
  await page.getByRole("menuitem", { name: "Delete scene" }).click();
  await expect(menu).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(menu).toBeVisible();
});
