import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { isNarrow, noSidewaysScroll, saved, stored } from "./helpers";

const check = async (page: Page) => {
  await noSidewaysScroll(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).slice(0, 3).join(" | ")}`)).toEqual([]);
};
const look = (page: Page) => page.locator("[data-style]").first();
const map = (page: Page) => page.getByRole("region", { name: "Your story so far" });
const field = (page: Page) => page.getByRole("textbox").first();
const main = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** To the first question, by the buttons a person would press. */
async function begin(page: Page, method = "A mystery", kind = "Something else") {
  await page.goto("/");
  await main(page, "New campaign").click();
  await page.getByRole("button", { name: new RegExp(`^${method}`) }).click();
  await page.getByRole("button", { name: new RegExp(`^${kind}`) }).click();
  await main(page, "Begin").click();
  await expect(page.getByText(/^Question 1 of/)).toBeVisible();
}
const answer = async (page: Page, ...texts: string[]) => {
  const before = await page.getByText(/^Question \d/).textContent();
  for (const [i, text] of texts.entries()) await page.getByRole("textbox").nth(i).fill(text);
  await page.getByRole("textbox").nth(texts.length - 1).press("Enter");
  await expect(page.getByText(before!, { exact: true })).toHaveCount(0);
};
const MYSTERY = [["Saltholm, a harbour that freezes in winter"], ["The light goes out"], ["Ingrid, who keeps the lighthouse"], ["She put it out herself."], ["A burnt letter", "Lamp oil", "Wet shoes"], ["The boathouse", "The lamp room", "The inn"], ["Nils, who came last week"]];

test.describe("choosing", () => {
  test("four methods, or an empty campaign", async ({ page }) => {
    await page.goto("/");
    await main(page, "New campaign").click();
    for (const name of ["One evening's adventure", "A villain with a plan", "A mystery", "Three acts"]) await expect(page.getByRole("button", { name: new RegExp(`^${name}`) })).toBeVisible();
    await check(page);
    await main(page, "Start empty").click();
    await page.getByRole("dialog").getByLabel("Name").fill("Skarv");
    await main(page, "Start").dblclick();
    await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue("Skarv");
    await saved(page);
    const all = await stored(page);
    expect(all.map((c) => [c.name, c.styleId, Object.keys(c.scenes).length])).toEqual([["Skarv", "paper", 1]]);
    await page.goBack();
    await expect(page.getByRole("button", { name: /^Skarv/ })).toBeVisible();
  });
  test("a kind of story brings its look, and any other can be chosen", async ({ page }) => {
    await page.goto("/new");
    await page.getByRole("button", { name: /^A mystery/ }).click();
    await check(page);
    await page.getByRole("button", { name: /^Space/ }).click();
    await expect(look(page)).toHaveAttribute("data-style", "star");
    await page.getByLabel("Look").selectOption({ label: "Blueprint" });
    await expect(look(page)).toHaveAttribute("data-style", "plan");
    await main(page, "Begin").click();
    await expect(look(page)).toHaveAttribute("data-style", "plan");
    await expect(main(page, "Start empty")).toBeVisible();
  });
  test("a story left halfway can be carried on, or begun again", async ({ page }) => {
    await begin(page, "A mystery", "Mystery");
    await answer(page, "Saltholm");
    await page.goto("/");
    await main(page, "New campaign").click();
    await expect(page.getByText("A mystery, in Saltholm")).toBeVisible();
    await check(page);
    await main(page, "Carry on").click();
    await expect(page.getByText("Question 2 of 7")).toBeVisible();
    await expect(look(page)).toHaveAttribute("data-style", "case");
    await page.goto("/new");
    await main(page, "Begin again").click();
    await expect(page.getByRole("button", { name: /^Three acts/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: /^Three acts/ })).toBeVisible();
    await expect(main(page, "Carry on")).toHaveCount(0);
  });
  test("an address from nowhere starts from the start", async ({ page }) => {
    for (const q of ["?q=3", "?done", "?kind"]) {
      await page.goto(`/new${q}`);
      await expect(page.getByRole("button", { name: /^Three acts/ })).toBeVisible();
    }
  });
});

test.describe("answering", () => {
  test("each answer is on the map at once, and carries the story on", async ({ page }) => {
    await begin(page);
    await check(page);
    for (const [i, texts] of MYSTERY.entries()) {
      await expect(page.getByText(`Question ${i + 1} of 7`)).toBeVisible();
      await expect(field(page)).toBeFocused();
      if (i === 2) await expect(page.getByText("Someone in Saltholm knows why.")).toBeVisible();
      if (i === 3) await expect(page.getByText("Only you and Ingrid know this.")).toBeVisible();
      if (i === 4) await check(page);
      for (const [n, text] of texts.entries()) {
        await page.getByRole("textbox").nth(n).fill(text);
        if (i !== 3) await expect(map(page).getByRole("button", { name: text.split(",")[0]! })).toBeAttached();
      }
      await page.getByRole("textbox").nth(texts.length - 1).press("Enter");
    }
    await expect(page.getByRole("heading", { name: "Your story is ready" })).toBeVisible();
    await expect(page.getByText("She put it out herself")).toHaveCount(0);
    await check(page);
  });
  test("says what was added", async ({ page }) => {
    await begin(page);
    await answer(page, "Saltholm");
    await expect(page.getByRole("status")).toHaveText("Added: Saltholm, a place");
    await answer(page, "The light goes out");
    await answer(page, "Ingrid, who keeps the lighthouse");
    await expect(page.getByRole("status")).toHaveText("Added: Ingrid, a person");
  });
  test("skip, back, reload and the map all keep what is written", async ({ page }) => {
    await begin(page);
    await answer(page, "Saltholm");
    await main(page, "Skip").click();
    await expect(page.getByText("Question 3 of 7")).toBeVisible();
    await answer(page, "Ingrid");
    await expect(page.getByText("Question 4 of 7")).toBeVisible();
    await main(page, "Back").click();
    await expect(field(page)).toHaveValue("Ingrid");
    await page.goBack();
    await expect(page.getByText("Question 2 of 7")).toBeVisible();
    await expect(field(page)).toHaveValue("");
    await field(page).fill("The light");
    await page.reload();
    await expect(field(page)).toHaveValue("The light");
    await map(page).getByRole("button", { name: "Saltholm" }).click();
    await expect(page.getByText("Question 1 of 7")).toBeVisible();
    await expect(field(page)).toHaveValue("Saltholm");
  });
  test("the die gives ideas, and what was written comes back", async ({ page }) => {
    await begin(page, "A villain", "Fantasy");
    await field(page).fill("My own aunt");
    const die = page.getByRole("button", { name: "Roll an idea" });
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const before = await field(page).inputValue();
      await die.click();
      await expect(field(page)).not.toHaveValue(before);
      seen.add(await field(page).inputValue());
    }
    expect(seen.size).toBe(6);
    await expect(page.getByText(/^From (Ironsworn|The Lazy)/)).toBeVisible();
    await page.getByRole("button", { name: "Bring back mine" }).click();
    await expect(field(page)).toHaveValue("My own aunt");
    await expect(page.getByRole("button", { name: "Bring back mine" })).toHaveCount(0);
  });
  test("what was written comes back even after the idea has been changed and rolled again", async ({ page }) => {
    await begin(page, "A villain", "Fantasy");
    const die = page.getByRole("button", { name: "Roll an idea" }), mine = page.getByRole("button", { name: "Bring back mine" });
    await field(page).fill("My own aunt");
    await die.click();
    await expect(field(page)).not.toHaveValue("My own aunt");
    await field(page).press("End");
    await field(page).pressSequentially(" of old");
    await expect(mine).toBeVisible();
    const changed = await field(page).inputValue();
    await die.click();
    await expect(field(page)).not.toHaveValue(changed);
    await mine.click();
    await expect(field(page)).toHaveValue(changed);
    await mine.click();
    await expect(field(page)).toHaveValue("My own aunt");
    await field(page).fill("");
    await mine.click();
    await expect(field(page)).toHaveValue(changed);
  });
  test("carrying on, Back goes one question back", async ({ page }) => {
    await begin(page);
    for (const text of ["Saltholm", "The light goes out", "Ingrid"]) await answer(page, text);
    await page.goto("/new");
    await main(page, "Carry on").click();
    await expect(page.getByText("Question 4 of 7")).toBeVisible();
    await main(page, "Back").click();
    await expect(page.getByText("Question 3 of 7")).toBeVisible();
    await expect(field(page)).toHaveValue("Ingrid");
    // Pressing what is being asked already isn't a step.
    await map(page).getByRole("button", { name: "Ingrid" }).click();
    await page.goBack();
    await expect(page.getByText("Question 2 of 7")).toBeVisible();
  });
  test("holding Enter doesn't run past the questions", async ({ page }) => {
    await begin(page);
    for (let i = 0; i < 4; i++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await expect(page.getByText("Question 2 of 7")).toBeVisible();
  });
  test("several fields say what they're about", async ({ page }) => {
    await begin(page);
    for (const [i, texts] of MYSTERY.slice(0, 4).entries()) { await expect(page.getByText(`Question ${i + 1} of 7`)).toBeVisible(); await answer(page, ...texts); }
    await expect(page.getByRole("group", { name: "Which three things point there?" }).getByRole("textbox")).toHaveCount(3);
  });
  test("by keyboard alone", async ({ page }) => {
    test.skip(isNarrow(page), "a phone has none");
    await page.goto("/new");
    await page.getByRole("button", { name: /^One evening/ }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: /^Horror/ }).focus();
    await page.keyboard.press("Enter");
    await main(page, "Begin").focus();
    await page.keyboard.press("Enter");
    await expect(field(page)).toBeFocused();
    await page.keyboard.type("Blackmere");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Question 2 of 6")).toBeVisible();
    await expect(field(page)).toBeFocused();
  });
  test("the longest answers fit on the smallest screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await begin(page);
    await answer(page, `${"Llanfairpwllgwyngyllgogerychwyrndrobwll".repeat(3)}, ${"a very long way from anywhere at all ".repeat(30)}`);
    for (let i = 1; i < 4; i++) await answer(page, "W".repeat(60));
    await answer(page, "W".repeat(60), "W".repeat(60), "W".repeat(60));
    await check(page);
    await expect(main(page, "Back")).toBeVisible();
  });
  test("stands still for those who have asked for it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await begin(page);
    await field(page).fill("Saltholm");
    await page.getByRole("button", { name: "Roll an idea" }).click();
    await answer(page, "Saltholm");
    await answer(page, "The light goes out");
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
    await page.goBack();
    await page.goBack();
    await main(page, "Surprise me").click();
    await expect(map(page).getByRole("button")).toHaveCount(11);
  });
  test("a phone can see the whole map", async ({ page }) => {
    test.skip(!isNarrow(page), "a large screen always does");
    await begin(page);
    await answer(page, "Saltholm");
    expect((await map(page).boundingBox())!.height).toBeLessThanOrEqual(200);
    await main(page, "See the whole map").click();
    expect((await map(page).boundingBox())!.height).toBeGreaterThan(700);
    await check(page);
    await main(page, "Close the map").click();
    expect((await map(page).boundingBox())!.height).toBeLessThanOrEqual(200);
  });
});

test.describe("finishing", () => {
  test("surprise me draws a whole story, which can be changed and opened", async ({ page }) => {
    await begin(page, "A mystery", "Fantasy");
    await field(page).fill("Saltholm");
    await main(page, "Surprise me").click();
    await expect(page.getByRole("heading", { name: "Your story is ready" })).toBeVisible();
    expect(await map(page).getByRole("button").count()).toBeLessThan(11);
    await expect(map(page).getByRole("button")).toHaveCount(11, { timeout: 4_500 });
    const names = () => map(page).getByRole("button").evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")!));
    const before = await names();
    expect(before[0]).toBe("Saltholm, a place");
    await check(page);

    await map(page).getByRole("button", { name: before[2]! }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Who wants it kept hidden?" })).toBeVisible();
    await sheet.getByRole("button", { name: "Roll an idea" }).click();
    await main(page, "Done").click();
    const after = await names();
    expect(after.filter((n, i) => n !== before[i])).toHaveLength(1);

    await page.getByLabel("Name your campaign").fill("The Skarv light");
    await main(page, "Open the story").click();
    await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue("The Skarv light");
    await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue(before[1]!.replace(/, a scene$/, ""));
    await saved(page);
    const [c, ...others] = await stored(page);
    expect(others).toEqual([]);
    expect(c).toMatchObject({ name: "The Skarv light", styleId: "map" });
    expect([Object.keys(c!.scenes).length, Object.keys(c!.entities).length, c!.links.length]).toEqual([5, 6, 6]);
    await page.goBack();
    await expect(page.getByRole("button", { name: /^The Skarv light/ })).toBeVisible();
    await main(page, "New campaign").click();
    await expect(main(page, "Carry on")).toHaveCount(0);
  });
  test("a card shows everything it's made of", async ({ page }) => {
    await begin(page, "A villain", "Fantasy");
    await field(page).fill("Ingrid");
    await main(page, "Surprise me").click();
    await page.keyboard.press("Shift");
    await map(page).getByRole("button", { name: "Ingrid, a person" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("textbox", { name: "Who wants something they shouldn't have?" })).toHaveValue("Ingrid");
    await expect(sheet.getByRole("textbox", { name: /^What do they want/ })).not.toHaveValue("");
  });
  test("opens the story after more steps than a browser remembers", async ({ page }) => {
    await begin(page, "A mystery");
    await page.evaluate(() => { for (let i = 0; i < 70; i++) history.pushState({ start: i + 4 }, "", "/new?q=1"); history.pushState({ start: 75 }, "", "/new?done"); });
    await main(page, "Open the story").click();
    await expect(page.getByRole("textbox", { name: "Title" })).toBeVisible();
  });
  test("a press shows it all at once", async ({ page }) => {
    await begin(page, "Three acts", "Space");
    await main(page, "Surprise me").click();
    await expect(page.getByRole("heading", { name: "Your story is ready" })).toBeVisible();
    await page.keyboard.press("Shift");
    await expect(map(page).getByRole("button")).toHaveCount(9, { timeout: 300 });
  });
  test("everything can be skipped, and no name given", async ({ page }) => {
    await begin(page, "A villain");
    for (let i = 0; i < 7; i++) {
      await expect(page.getByText(`Question ${i + 1} of 7`)).toBeVisible();
      await main(page, "Skip").click();
    }
    await main(page, "Open the story").dblclick();
    await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue("Untitled campaign");
    await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("The first sign");
    await saved(page);
    expect(await stored(page)).toHaveLength(1);
  });
  test("says so when the browser can't store it, and keeps the answers", async ({ page }) => {
    await page.addInitScript(() => void (IDBFactory.prototype.open = () => { throw new DOMException("no", "QuotaExceededError"); }));
    await page.goto("/new");
    await page.getByRole("button", { name: /^One evening/ }).click();
    await main(page, "Begin").click();
    await field(page).fill("Redhill");
    await main(page, "Surprise me").click();
    await main(page, "Open the story").click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("can't store campaigns");
    await expect(page.getByRole("main").getByRole("alert")).toBeInViewport();
    await page.getByLabel("Name your campaign").fill("Kept");
    await page.reload();
    await expect(page.getByLabel("Name your campaign")).toHaveValue("Kept");
    await expect(map(page).getByRole("button", { name: "Redhill" })).toBeVisible();
  });
});
