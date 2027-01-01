import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { addEntity, addLink, addScene, editScene, newCampaign, type Campaign, type Node } from "@gme/core";
import { isNarrow, noSidewaysScroll, saved, start, stored } from "./helpers";

const p = (...content: Node[]): Node => ({ type: "paragraph", content }), text = (words: string): Node => ({ type: "text", text: words });
const ASKS = ["Who do they meet first?", "What does that person want?"];

/** Two scenes that name Saltholm in plain words, and Ingrid, of whom nothing is known. */
function story(): { c: Campaign; one: string; two: string; ingrid: string } {
  let c = newCampaign("Skarv");
  const one = c.chapters[0]!.sceneIds[0]!;
  const added = addEntity(c, "person", "Ingrid"), second = addScene(added.campaign, "", { title: "The tower" });
  const at: Node = { type: "mention", attrs: { id: added.id, label: "Ingrid" } };
  c = editScene(second.campaign, one, { title: "Ashore", body: { type: "doc", content: [p(text("They reach Saltholm at night. In Saltholm nobody asks. "), at)] } });
  c = editScene(c, second.id, { body: { type: "doc", content: [p(text("All of Saltholm can see it. "), at)] } });
  c = addLink(c, one, second.id, "");
  return { c, one, two: second.id, ingrid: added.id };
}
const box = (page: Page) => page.getByRole("region", { name: "What's next" });
const check = async (page: Page) => {
  await noSidewaysScroll(page);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
};
const body = (page: Page) => page.getByRole("textbox", { name: "What happens" });

test.describe("prompts", () => {
  const asked = () => {
    const s = story();
    s.c.scenes[s.one] = { ...s.c.scenes[s.one]!, asks: ASKS };
    s.c.entities[s.ingrid] = { ...s.c.entities[s.ingrid]!, asks: ["What are they afraid of?"] };
    return s;
  };
  test("stand by the text, can be put away one by one, and come back with undo", async ({ page }) => {
    const { c, one } = asked();
    await start(page, c, `&scene=${one}`);
    const asks = page.getByRole("list", { name: "Still to decide" }).getByRole("listitem");
    await expect(asks).toHaveText(ASKS);
    await expect(body(page)).not.toContainText("Who do they meet");
    await check(page);
    await page.getByRole("button", { name: `Put away: ${ASKS[0]}` }).click();
    await expect(asks).toHaveText([ASKS[1]!]);
    // Focus stays where the work is.
    await expect(page.getByRole("button", { name: `Put away: ${ASKS[1]}` })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(body(page)).toBeFocused();
    await page.getByRole("button", { name: "Undo" }).click();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(asks).toHaveText(ASKS);
  });
  test("go away when something has been written and the text is left", async ({ page }) => {
    const { c, one } = asked();
    await start(page, c, `&scene=${one}`);
    const asks = page.getByRole("list", { name: "Still to decide" });
    await body(page).click();
    await page.getByRole("textbox", { name: "Title" }).click();
    await expect(asks).toBeVisible();
    await body(page).click();
    await page.keyboard.press("End");
    await page.keyboard.type(" opens the door.");
    await expect(asks).toBeVisible();
    await page.getByRole("textbox", { name: "Title" }).click();
    await expect(asks).toHaveCount(0);
    await saved(page);
    expect((await stored(page))[0]!.scenes[one]!.asks).toBeUndefined();
  });
  test("go away too when the tools were used last", async ({ page }) => {
    const { c, one } = asked();
    await start(page, c, `&scene=${one}`);
    await body(page).click();
    await page.keyboard.type("Rain. ");
    await page.getByRole("button", { name: "Bold" }).focus();
    await page.getByRole("textbox", { name: "Title" }).click();
    await expect(page.getByRole("list", { name: "Still to decide" })).toHaveCount(0);
  });
  test("are for people too, and never in a text file", async ({ page }) => {
    const { c, ingrid } = asked();
    await start(page, c, `&tab=people&entity=${ingrid}`);
    await expect(page.getByText("What are they afraid of?")).toBeVisible();
    for (const item of ["Save as text, with your secrets", "Save as text for players"]) {
      await page.getByRole("button", { name: "Campaign menu" }).click();
      const coming = page.waitForEvent("download");
      await page.getByRole("menuitem", { name: item }).click();
      const file = await readFile(await (await coming).path(), "utf8");
      expect(file).toContain("They reach Saltholm");
      expect(file).not.toContain("afraid of");
      expect(file).not.toContain("meet first");
    }
  });
});

test.describe("what's next", () => {
  test("a name written again and again becomes a place, in one step", async ({ page }) => {
    await start(page, story().c);
    await expect(box(page)).toContainText("You've written Saltholm 3 times.");
    await check(page);
    await box(page).getByRole("button", { name: "Place" }).click();
    await expect(box(page)).not.toContainText("Saltholm");
    await saved(page);
    let [c] = await stored(page);
    expect(Object.values(c!.entities).map((e) => [e.kind, e.name])).toContainEqual(["place", "Saltholm"]);
    expect(JSON.stringify(c!.scenes)).not.toContain("reach Saltholm");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(box(page)).toContainText("Saltholm 3 times");
    await saved(page);
    [c] = await stored(page);
    expect(Object.keys(c!.entities)).toHaveLength(1);
    expect(JSON.stringify(c!.scenes)).toContain("reach Saltholm");
  });
  test("leads to what it's about", async ({ page }) => {
    const { c, one } = story();
    const clue = addEntity(c, "clue", "The wet boots"), lost = addScene(clue.campaign, "", { title: "The cellar" });
    await start(page, { ...lost.campaign, quiet: ["name:saltholm"] });
    await box(page).getByRole("listitem").filter({ hasText: "Ingrid is in 2 scenes" }).getByRole("button", { name: "Write it" }).click();
    await expect(page.getByRole("region", { name: "About" }).getByRole("textbox", { name: "Name" })).toHaveValue("Ingrid");
    await page.goBack();
    await box(page).getByRole("listitem").filter({ hasText: "The wet boots can't be found" }).getByRole("button", { name: "Open it" }).click();
    await expect(page.getByRole("textbox", { name: "Name" }).last()).toHaveValue("The wet boots");
    await page.goBack();
    await box(page).getByRole("listitem").filter({ hasText: "Nothing leads to The cellar" }).getByRole("button", { name: "Open it" }).click();
    await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("The cellar");
    expect(one).toBeTruthy();
  });
  test("asks for someone, and somewhere, when there is nobody", async ({ page }) => {
    const { c, ingrid } = story();
    delete c.entities[ingrid];
    await start(page, { ...c, quiet: ["name:saltholm"] });
    await box(page).getByRole("button", { name: "Add a person" }).click();
    await expect(page.getByRole("textbox", { name: "Name" }).last()).toBeFocused();
    await page.keyboard.type("Nils");
    await page.goBack();
    await expect(box(page).getByRole("button", { name: "Add a person" })).toHaveCount(0);
    await expect(box(page).getByRole("button", { name: "Add a place" })).toBeVisible();
  });
  test("what is put away stays away, and the whole box can be", async ({ page }) => {
    await start(page, story().c);
    await box(page).getByRole("button", { name: "No", exact: true }).click();
    await expect(box(page)).not.toContainText("Saltholm");
    await expect(box(page)).toContainText("Ingrid is in 2 scenes");
    await expect(box(page).getByRole("button", { name: "Write it" })).toBeFocused();
    await saved(page);
    await page.reload();
    await expect(box(page)).toContainText("Ingrid is in 2 scenes");
    await expect(box(page)).not.toContainText("Saltholm");
    const menu = async (item: string) => { await page.getByRole("button", { name: "Campaign menu" }).click(); await page.getByRole("menuitem", { name: item }).click(); };
    await menu("Hide What's next");
    await expect(box(page)).toHaveCount(0);
    await menu("Show What's next");
    await expect(box(page)).toContainText("Ingrid is in 2 scenes");
    await box(page).getByText("What's next").click();
    await expect(box(page).getByText("Ingrid is in 2 scenes")).toBeHidden();
  });
  test("isn't there when there is nothing to say", async ({ page }) => {
    await start(page, newCampaign("Empty"));
    await expect(page.getByRole("region", { name: "Outline" })).toBeVisible();
    await page.waitForTimeout(700);
    await expect(box(page)).toHaveCount(0);
  });
  test("is in reach under a long outline, and fits the smallest screen", async ({ page }) => {
    let { c } = story();
    for (let i = 0; i < 40; i++) c = addScene(c, "", { title: `Scene ${i}` }).campaign;
    if (isNarrow(page)) await page.setViewportSize({ width: 320, height: 568 });
    await start(page, c);
    await expect(box(page)).toBeVisible();
    if (!isNarrow(page)) await expect(box(page)).toBeInViewport();
    await check(page);
  });
});
