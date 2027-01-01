import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { addScene, newCampaign as make } from "@gme/core";
import { newCampaign, noSidewaysScroll, saved, start, stored } from "./helpers";

const fromMenu = async (page: Page, item: string) => {
  await page.getByRole("button", { name: "Campaign menu" }).click();
  const coming = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: item }).click();
  const file = await coming;
  return { name: file.suggestedFilename(), path: await file.path(), text: await readFile(await file.path(), "utf8") };
};

test("make, restyle, close, come back, save, delete and bring back", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("No campaigns yet.")).toBeVisible();
  await expect(page.getByText("Open a file")).toBeVisible();
  await noSidewaysScroll(page);

  await newCampaign(page);
  await saved(page);
  await noSidewaysScroll(page);
  const root = page.locator("[data-style]").first();
  await expect(root).toHaveAttribute("data-style", "paper");
  await page.getByRole("tab", { name: "Style" }).click();
  await page.getByRole("button", { name: /^Pixel/ }).click();
  await expect(root).toHaveAttribute("data-style", "pixel");
  await noSidewaysScroll(page);
  await saved(page);

  await page.reload();
  await expect(root).toHaveAttribute("data-style", "pixel");
  await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue("The Skarv light");

  const before = (await stored(page))[0]!;
  const file = await fromMenu(page, "Save to a file");
  expect(file.name).toBe("the-skarv-light.campaign.json");
  expect(JSON.parse(file.text)).toEqual(before);

  await page.getByRole("link", { name: "All campaigns" }).click();
  await page.getByRole("button", { name: "Delete The Skarv light" }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.getByRole("button", { name: /^The Skarv light/ })).toBeVisible();
  await page.getByRole("button", { name: "Delete The Skarv light" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No campaigns yet.")).toBeVisible();

  await page.getByLabel("Open a file").setInputFiles(file.path);
  await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue("The Skarv light");
  expect(await stored(page)).toEqual([before]);
});

test("Markdown for players leaves secrets out", async ({ page }) => {
  const c = make("Skarv");
  const s = Object.values(c.scenes)[0]!;
  s.title = "Ashore";
  s.body.content = [{ type: "secret", content: [{ type: "paragraph", content: [{ type: "text", text: "She put it out." }] }] }];
  await start(page, c);
  expect((await fromMenu(page, "Save as text, with your secrets")).text).toContain("She put it out.");
  const open = await fromMenu(page, "Save as text for players");
  expect(open.text).toContain("Ashore");
  expect(open.text).not.toContain("She put it out.");
});

test("a file that can't be read says so and changes nothing", async ({ page }) => {
  await start(page, addScene(make("Skarv"), "", { title: "Two" }).campaign);
  await page.getByRole("link", { name: "All campaigns" }).click();
  const before = await stored(page);
  const give = (text: string) => page.getByLabel("Open a file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await give("not json at all");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("This file can't be read.");
  await give('{"hello":1}');
  await expect(page.getByRole("main").getByRole("alert")).toContainText("This isn't a campaign file.");
  await give('{"format":"gme-campaign","version":9}');
  await expect(page.getByRole("main").getByRole("alert")).toContainText("newer version");
  expect(await stored(page)).toEqual(before);
});

test("two tabs: the older one doesn't write over the newer", async ({ page, context }) => {
  const c = make("Skarv");
  await start(page, c);
  const other = await context.newPage();
  await other.goto(`/c?id=${c.id}`);
  const name = (p: Page) => p.getByRole("textbox", { name: "Campaign name" });
  await expect(name(other)).toHaveValue("Skarv");
  await name(page).fill("From the first");
  await saved(page);
  await name(other).fill("From the second");
  await expect(other.getByRole("main").getByRole("alert")).toContainText("changed in another tab");
  expect((await stored(page)).map((x) => x.name)).toEqual(["From the first"]);
  await other.getByRole("button", { name: "Keep mine as a copy" }).click();
  await expect(name(other)).toHaveValue("From the second (copy)");
  expect((await stored(page)).map((x) => x.name).sort()).toEqual(["From the first", "From the second (copy)"]);
});

test("a campaign that isn't here says so", async ({ page }) => {
  await page.goto("/c?id=gone");
  await expect(page.getByText("This campaign isn't in this browser.")).toBeVisible();
  await page.getByRole("link", { name: "All campaigns" }).click();
  await expect(page.getByText("No campaigns yet.")).toBeVisible();
});

test("a dialog closes on Escape and beside it, and gives focus back", async ({ page }) => {
  await page.goto("/new");
  const opener = page.getByRole("button", { name: "Start empty" });
  for (const close of [() => page.keyboard.press("Escape"), () => page.mouse.click(5, 5)]) {
    await opener.click();
    await expect(page.getByRole("dialog").getByLabel("Name")).toBeFocused();
    await close();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
});
