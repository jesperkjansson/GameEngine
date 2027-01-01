import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { isNarrow, newCampaign, saved, stored } from "./helpers";

// The design's own measure: "a game master can write a six-scene campaign,
// close the browser, come back, and move it to another computer."
test("six scenes, written here, carried to another computer", async ({ browser, page, context }) => {
  test.slow();
  const scenes = ["Washed ashore", "The dark tower", "Low tide", "The lamp room", "Nils's boathouse", "Light again"];
  await newCampaign(page);
  const narrow = isNarrow(page);
  for (const [i, title] of scenes.entries()) {
    if (narrow) {
      if (i === 0) await page.getByRole("button", { name: /^Untitled scene/ }).click();
      else await page.getByRole("button", { name: "Add a scene" }).click();
      await page.getByRole("textbox", { name: "Title" }).fill(title);
    } else {
      const line = page.getByRole("textbox", { name: `Scene ${i + 1}`, exact: true });
      if (i === 0) await line.click();
      await expect(line).toBeFocused();
      await page.keyboard.type(title);
    }
    const text = page.getByRole("textbox", { name: "What happens" });
    await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue(title);
    await text.click();
    await page.keyboard.type(i % 2 ? `Here is @Ingrid` : "The wind turns.");
    if (i === 1) await page.getByRole("option", { name: "New person: Ingrid" }).click();
    else if (i % 2) await page.getByRole("option", { name: "Ingrid", exact: true }).click();
    if (i === 3) {
      await page.keyboard.press("Enter");
      await page.keyboard.type("She put it out.");
      await page.getByRole("button", { name: "Only I can see this" }).click();
    }
    if (i > 0) await page.getByRole("combobox", { name: "Leads to" }).selectOption({ label: scenes[i - 1]! });
    if (narrow) await page.getByRole("button", { name: "Close the scene" }).click();
    else if (i < 5) {
      await page.getByRole("textbox", { name: `Scene ${i + 1}`, exact: true }).focus();
      await page.keyboard.press("Enter");
    }
  }
  await saved(page);
  const written = (await stored(page))[0]!;
  expect(written.chapters[0]!.sceneIds.map((id) => written.scenes[id]!.title)).toEqual(scenes);
  expect(Object.values(written.entities).map((e) => e.name)).toEqual(["Ingrid"]);
  expect(written.links).toHaveLength(5);

  // Closed, and come back to from the list.
  await page.close();
  const again = await context.newPage();
  await again.goto("/");
  await again.getByRole("button", { name: /^The Skarv light/ }).click();
  await saved(again);
  await again.getByRole("button", { name: "Campaign menu" }).click();
  const coming = again.waitForEvent("download");
  await again.getByRole("menuitem", { name: "Save to a file" }).click();
  const file = await (await coming).path();
  expect(JSON.parse(await readFile(file, "utf8"))).toEqual(written);

  // Another computer: nothing in common but the file.
  const other = await (await browser.newContext()).newPage();
  await other.goto(new URL("/", again.url()).href);
  await expect(other.getByText("No campaigns yet.")).toBeVisible();
  await other.getByLabel("Open a file").setInputFiles(file);
  await saved(other);
  expect(await stored(other)).toEqual([written]);
});

test("nothing is asked of the network while writing", async ({ page }) => {
  await newCampaign(page);
  await page.getByRole("tab", { name: "People and places" }).click();
  await page.getByRole("tab", { name: "Story" }).click();
  await page.waitForTimeout(1500); // the text editor is fetched a second after the page
  await page.waitForLoadState("networkidle");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.getByRole("textbox", { name: "Campaign name" }).fill("Written offline");
  await saved(page);
  expect(asked).toEqual([]);
});

test("text can be saved without a network, once the page has been open", async ({ page, context }) => {
  await newCampaign(page);
  await page.waitForTimeout(1500);
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Campaign menu" }).click();
  await page.getByRole("menuitem", { name: "Save as text for players" }).click();
  expect((await download).suggestedFilename()).toMatch(/-players\.md$/);
});
