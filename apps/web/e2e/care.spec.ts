import { expect, test, type Page } from "@playwright/test";
import { newCampaign as make, type Campaign } from "@gme/core";
import { isNarrow, saved, start, stored } from "./helpers";
import { sample } from "./sample";

// What a person could lose, or show by mistake, if we weren't careful.
const c = sample();
const text = (page: Page) => page.getByRole("textbox", { name: "What happens" });
const openFile = (page: Page, campaign: unknown) =>
  page.getByLabel("Open a file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(campaign)) });

for (const way of ["reload", "close", "go elsewhere"] as const) {
  test(`the last words are there after: ${way}`, async ({ page, context }) => {
    await start(page, c, `&scene=${c.ids["ashore"]}`);
    await text(page).click();
    for (const word of ["Alpha", "Beta", "Gamma"]) {
      await page.keyboard.press("Control+End");
      await page.keyboard.insertText(word);
      let next = page;
      if (way === "reload") await page.reload();
      else if (way === "go elsewhere") { await page.goto("/credits"); await page.goBack(); }
      else {
        next = await context.newPage();
        await page.close({ runBeforeUnload: true });
        await next.goto(`/c?id=${c.id}&scene=${c.ids["ashore"]}`);
      }
      page = next;
      await expect(text(page)).toContainText(word);
      await text(page).click();
    }
    await saved(page);
    expect(JSON.stringify(await stored(page))).toContain("Gamma");
  });
}

test("an idea is kept from its first letter, and undone like anything else", async ({ page }) => {
  await start(page, c);
  const ideas = page.getByRole("region", { name: "Loose ideas" });
  const add = ideas.getByRole("textbox", { name: "Add an idea" });
  await add.click();
  await page.keyboard.type("Bells under water");
  await page.reload();
  await expect(ideas.getByRole("textbox", { name: "Idea 2" })).toHaveValue("Bells under water");
  await add.click();
  await page.keyboard.type("Fog");
  await page.keyboard.press("Control+z");
  await expect(add).toHaveValue("");
  await expect(ideas.getByRole("textbox", { name: "Idea 2" })).toHaveValue("Bells under water");
  await page.keyboard.type("Gone");
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Delete");
  await page.keyboard.press("Tab");
  await saved(page);
  expect((await stored(page))[0]!.ideas.map((i) => i.text)).toEqual(["The bell that rings twice", "Bells under water"]);
});

test("one odd file doesn't lock the others away", async ({ page }) => {
  await start(page, make("Good"));
  await page.goto("/");
  await openFile(page, { ...make("Odd"), id: "a&b#c", updatedAt: 1e17 });
  await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue("Odd");
  await page.goto("/");
  await expect(page.getByRole("button", { name: /^Good/ })).toBeVisible();
  await page.getByRole("button", { name: /^Odd/ }).click();
  await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue("Odd");
});

test("names that mean something to the computer are only names", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const odd: Campaign = make("Odd"), id = odd.chapters[0]!.sceneIds[0]!;
  odd.scenes[id]!.body = { type: "doc", content: [{ type: "paragraph", content: [{ type: "mention", attrs: { id: "constructor", label: "Someone" } }] }] };
  await start(page, odd, `&scene=${id}`);
  await expect(text(page)).toHaveText("Someone");
  for (const query of ["&scene=constructor", "&tab=people&entity=constructor"]) {
    await page.goto(`/c?id=${odd.id}${query}`);
    await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue("Odd");
  }
  expect(errors).toEqual([]);
});

test("moving the first scene up doesn't take the writing with it", async ({ page }) => {
  test.skip(isNarrow(page), "the outline can't be written in on a phone");
  await start(page, c, `&scene=${c.ids["ashore"]}`);
  await page.getByRole("textbox", { name: "Scene 1", exact: true }).click();
  await page.keyboard.press("Alt+ArrowUp");
  await text(page).click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("story");
  await expect(text(page)).toContainText("story");
  await expect(page.getByRole("textbox", { name: "Scene 1", exact: true })).toHaveValue("Washed ashore");
});

test("a bullet can be only for me", async ({ page }) => {
  await start(page, c, `&scene=${c.ids["tide"]}`);
  await text(page).click();
  await page.keyboard.type("- Nets");
  await page.keyboard.press("Enter");
  await page.keyboard.type("A body");
  await page.getByRole("button", { name: "Only I can see this" }).click();
  await expect(text(page).getByRole("group", { name: "Only you can see this" })).toHaveText("A body");
  await page.keyboard.type(", and a ring");
  await expect(text(page).getByRole("group", { name: "Only you can see this" })).toHaveText("A body, and a ring");
});

test("when the browser can't store, nothing written is lost on the way out and back", async ({ page }) => {
  await start(page, c, `&scene=${c.ids["ashore"]}`);
  await text(page).click();
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException("full", "QuotaExceededError"); }; });
  await page.keyboard.type("Precious");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("can't store");
  await page.getByRole("link", { name: "All campaigns" }).click();
  await page.getByRole("button", { name: /^The Skarv light/ }).click();
  await expect(page.getByTestId("status")).toHaveText("Not saved");
  await page.goBack(); await page.goBack();
  await expect(text(page)).toContainText("Precious");
  let asked = false;
  page.on("dialog", (d) => { asked = d.type() === "beforeunload"; void d.accept(); });
  await text(page).click(); // browsers ask only someone who has used the page
  await page.reload();
  expect(asked).toBe(true);
});

test("an idea found in search is shown, from wherever you were", async ({ page }) => {
  await start(page, c);
  if (isNarrow(page)) await page.getByRole("button", { name: "Board", exact: true }).click();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("textbox")).toBeFocused();
  await page.keyboard.type("rings twice");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Idea 1" })).toBeFocused();
});

test("when a page fails, it says so and leads on", async ({ page }) => {
  await start(page, c);
  await page.addInitScript(() => { Intl.DateTimeFormat.prototype.format = () => { throw new Error("no"); }; Object.defineProperty(Intl.DateTimeFormat.prototype, "format", { get: () => () => { throw new Error("no"); } }); });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "This page couldn't be shown" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("what can't be pressed yet doesn't look as if it could", async ({ page }) => {
  await page.route("**/*.js", async (route) => { await new Promise((r) => setTimeout(r, 800)); await route.continue(); });
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.getByRole("button", { name: "New campaign" })).toBeDisabled();
  await expect(page.getByLabel("Open a file")).toBeDisabled();
  await page.getByRole("button", { name: "New campaign" }).click(); // waits, as a person would
  await expect(page.getByRole("button", { name: "Start empty" })).toBeVisible({ timeout: 10_000 });
});
