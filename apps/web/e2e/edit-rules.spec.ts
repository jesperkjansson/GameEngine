import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { noSidewaysScroll, saved, stored } from "./helpers";
import { falls, sheetFor } from "./sheetFor";

const sheet = (page: Page) => page.getByRole("region", { name: "Sheet" });
const edit = (page: Page) => page.getByRole("button", { name: "Change the sheet" }).click();
const done = (page: Page) => sheet(page).getByRole("button", { name: "Done" }).first().click();
/** The line of a part: what opens it. */
const line = (page: Page, name: string) => sheet(page).locator("button[aria-expanded]", { has: page.getByText(name, { exact: true }) });
const field = (page: Page, name: string) => sheet(page).getByRole("textbox", { name, exact: true });
const formula = (page: Page, name = "Formula") => sheet(page).getByRole("combobox", { name, exact: true });
async function add(page: Page, to: string, type: string, name: string) {
  await sheet(page).getByRole("button", { name: to, exact: true }).click();
  await page.getByRole("menuitem", { name: type, exact: true }).click();
  await expect(field(page, "Name").last()).toBeFocused();
  await page.keyboard.type(name);
}
async function menu(page: Page, name: string, action: string) {
  await sheet(page).getByRole("button", { name: `More about ${name}`, exact: true }).click();
  await page.getByRole("menuitem", { name: action, exact: true }).click();
}

test("a number, and something worked out from it, for everyone at once", async ({ page }) => {
  await sheetFor(page, "empty");
  await edit(page);
  await expect(sheet(page)).toContainText("changes on every Character sheet");
  await add(page, "Add something", "A number", "Might");
  await add(page, "Add something", "Worked out", "Double might");
  await formula(page).fill("");
  await formula(page).pressSequentially("mi");
  await expect(page.getByRole("listbox", { name: "Formula" }).getByRole("option")).toHaveText(["Might0"]);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.keyboard.type(" * 2 + 3");
  await expect(formula(page)).toHaveValue("Might * 2 + 3");
  await expect(formula(page)).toHaveAccessibleDescription("For Ingrid Moe: 3");
  await done(page);
  await sheet(page).getByRole("spinbutton", { name: "Might" }).fill("5");
  await expect(sheet(page)).toContainText("Double might13");
  // Another who has such a sheet has it too.
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: /Nils/ }).first().click();
  await page.getByRole("button", { name: "Give a sheet: Character" }).click();
  await expect(sheet(page)).toContainText("Double might3");
});

test("a mistake is explained, and isn't kept", async ({ page }) => {
  await sheetFor(page, "fate");
  await edit(page);
  await add(page, "Add to Skills", "Worked out", "Courage");
  const says = async (text: string, words: string) => {
    await formula(page).fill(text);
    await page.keyboard.press("Escape");
    await expect(formula(page)).toHaveAccessibleDescription(words);
  };
  await says("Will + 2", "For Ingrid Moe: 2");
  await says("Wil + 2", "There is nothing called “Wil”. Did you mean Will?");
  await says("(Will + 2", "A bracket isn't closed.");
  await says("Will +", "It isn't finished.");
  await says("Courage + 1", "It leads back to itself: Courage, Courage.");
  await expect(formula(page)).toHaveAttribute("aria-invalid", "true");
  await done(page);
  await expect(sheet(page)).toContainText("Courage2");
});

test("removing what others use says who, and one undo brings it back", async ({ page }) => {
  await sheetFor(page, "fifth", { strength: 16 });
  await edit(page);
  await menu(page, "Strength", "Remove");
  await expect(page.getByRole("dialog")).toContainText("It's used by Strength modifier.");
  await page.getByRole("button", { name: "Keep it" }).click();
  await menu(page, "Strength", "Remove");
  await page.getByRole("button", { name: "Remove it" }).click();
  await expect(line(page, "Strength")).toHaveCount(0);
  await expect(line(page, "Strength modifier")).toContainText("–");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(line(page, "Strength modifier")).toContainText("+3");
  // Nobody uses it: no question, and focus stays near.
  await menu(page, "Species", "Remove");
  await expect(line(page, "Species")).toHaveCount(0);
  await expect(sheet(page).getByRole("button", { name: "Add something" }).first()).toBeFocused();
});

test("moved, renamed, and turned into something else", async ({ page }) => {
  await sheetFor(page, "blades");
  await edit(page);
  await menu(page, "Alias", "Move up");
  await expect(line(page, "Alias")).toBeFocused();
  const names = () => sheet(page).getByRole("group", { name: "No heading" }).locator("[aria-expanded]:not([aria-haspopup])").evaluateAll((all) => all.slice(0, 2).map((x) => x.textContent));
  expect(await names()).toEqual(["AliasText", "PlaybookText"]);
  await line(page, "Alias").click();
  await field(page, "Name").fill("Known as");
  await sheet(page).getByLabel("What it holds").selectOption("A choice");
  await sheet(page).getByRole("textbox", { name: "Choice 1" }).fill("Fox");
  await done(page);
  await expect(sheet(page).getByRole("combobox", { name: "Known as" })).toHaveValue("0");
  await expect(sheet(page).getByRole("combobox", { name: "Known as" })).toContainText("Fox");
  // What a formula needs can't become text.
  await edit(page);
  await line(page, "Hunt").click();
  await sheet(page).getByLabel("What it holds").selectOption("Text");
  await expect(sheet(page).getByRole("alert").filter({ hasText: /\S/ })).toHaveText("Insight: Hunt is text, and can't be counted with.");
});

test("everyone keeps what they chose when the choices change", async ({ page }) => {
  await sheetFor(page, "blades", { vice: 2 });
  await edit(page);
  await line(page, "Vice").click();
  await sheet(page).getByRole("button", { name: "Remove Gambling" }).click();
  await sheet(page).getByRole("button", { name: "Move Luxury up" }).click();
  await done(page);
  await expect(sheet(page).getByRole("combobox", { name: "Vice", exact: true })).toHaveValue("0");
  await saved(page);
  expect((await stored(page))[0]!.rules!["blades"]!.sheets[0]!.sections[0]!.parts[4]).toMatchObject({ options: ["Luxury", "Faith", "Obligation", "Pleasure", "Stupor", "Weird"] });
});

test("a whole small sheet by keyboard alone, and rolled", async ({ page }) => {
  await sheetFor(page, "empty");
  const key = async (...keys: string[]) => { for (const k of keys) await page.keyboard.press(k); };
  /** Focus by tabbing there, as someone without a mouse would. */
  async function tabTo(name: string | RegExp, role: "button" | "textbox" | "combobox" | "checkbox" = "button", back = false) {
    const to = sheet(page).getByRole(role, { name, exact: typeof name === "string" });
    for (let i = 0; i < 90; i++) {
      if (await to.evaluateAll((all) => all.includes(document.activeElement as never))) return;
      await key(back ? "Shift+Tab" : "Tab");
    }
    throw new Error(`Can't reach ${String(name)}`);
  }
  await sheet(page).getByRole("button", { name: "Change the sheet" }).focus();
  await key("Enter");
  await tabTo("Add a heading");
  await key("Enter");
  await expect(field(page, "Heading").last()).toBeFocused();
  await page.keyboard.type("Skills");
  await key("Tab", "Tab");
  await tabTo(/^Add to .*Skills$/);
  await key("Enter", "Enter"); // a number, the first there is
  await expect(field(page, "Name").last()).toBeFocused();
  await page.keyboard.type("Sailing");
  await tabTo(/^Add to .*Skills$/);
  await key("Enter", "End", "Enter"); // a roll, the last
  await expect(field(page, "Name").first()).toBeFocused();
  await page.keyboard.type("Try it");
  await tabTo("Sailing", "checkbox");
  await key("Space");
  await tabTo("Total", "combobox");
  await key("End");
  await page.keyboard.type(" + It");
  await expect(formula(page, "Total")).toHaveValue("sum(Dice) + It");
  await tabTo("Done");
  await key("Enter");
  await expect(sheet(page).getByRole("button", { name: "Try it: Sailing" })).toBeVisible();
  await falls(page, 3);
  await tabTo("Try it: Sailing");
  await key("Enter");
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText(/Sailing 0\. .*4\. 4\./);
});

test("a roll with questions, results and words", async ({ page }) => {
  await sheetFor(page, "empty");
  await edit(page);
  await line(page, "Roll dice").click();
  await sheet(page).getByRole("button", { name: "Add a result" }).click();
  const results = sheet(page).getByRole("group", { name: "What it means: the first that's true" });
  await results.getByRole("textbox", { name: "Name" }).fill("High");
  await results.getByRole("combobox", { name: "When" }).fill("Total >= 4");
  await results.getByLabel("Is it good?").selectOption("Good");
  await sheet(page).getByRole("button", { name: "Add a result" }).click();
  await results.getByRole("textbox", { name: "Name" }).last().fill("Low");
  // What the total needs isn't taken away.
  await sheet(page).getByRole("button", { name: "Remove Add", exact: true }).click();
  await expect(sheet(page).getByRole("alert").filter({ hasText: /\S/ })).toContainText("add isn't there");
  await done(page);
  await falls(page, 4);
  await sheet(page).getByRole("button", { name: "Roll dice" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Roll", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText(/5\. High\.$/);
});

test("a list with its columns, and another kind of sheet", async ({ page }) => {
  await sheetFor(page, "empty");
  await edit(page);
  await add(page, "Add something", "A list", "Gear");
  await add(page, "Add to Gear", "A number", "Weight");
  await add(page, "Add something", "Worked out", "Load");
  await formula(page).fill("sum(Gear: Weight)");
  await sheet(page).getByRole("button", { name: "Make another kind of sheet" }).click();
  await field(page, "What this kind of sheet is called").fill("Ship");
  await add(page, "Add something", "A clock", "Sinking");
  await done(page);
  await expect(sheet(page).getByRole("slider", { name: "Sinking" })).toBeVisible();
  await sheet(page).getByLabel("Kind of sheet").selectOption("Character");
  await sheet(page).getByRole("button", { name: "Add to Gear" }).click();
  await sheet(page).getByRole("spinbutton", { name: "Weight" }).fill("4");
  await expect(sheet(page)).toContainText("Load4");
});

for (const game of ["fifth", "blades"] as const)
  test(`every part of ${game} opens on a small phone, and can be read by everyone`, async ({ page }) => {
    test.slow(); // some forty looks at the whole page
    await page.setViewportSize({ width: 320, height: 700 });
    await sheetFor(page, game);
    await edit(page);
    const all = sheet(page).locator("[aria-expanded]:not([aria-haspopup])"), seen = new Set<string>();
    await expect(all.first()).toBeVisible();
    for (let i = 0; i < (await all.count()); i++) {
      const kind = (await all.nth(i).textContent())!.replace(/^.*?(A number|Text|A choice|A track|A clock|Worked out|A list|A roll).*$/, "$1");
      if (seen.has(kind)) continue;
      seen.add(kind);
      await all.nth(i).click();
      await noSidewaysScroll(page);
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${kind} ${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
      await all.nth(i).click();
    }
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });

test("what's changed is kept in the file, and names too long aren't", async ({ page }) => {
  await sheetFor(page, "empty");
  await edit(page);
  await line(page, "Roll dice").click();
  await field(page, "Name").first().fill("x".repeat(70));
  await expect(field(page, "Name").first()).toHaveValue("Roll dice");
  await field(page, "Name").first().fill("Throw");
  await saved(page);
  await page.reload();
  await expect(sheet(page).getByRole("button", { name: "Throw" })).toBeVisible();
});

test("a new part doesn't have what was filled in on one that's gone", async ({ page }) => {
  await sheetFor(page, "empty");
  await edit(page);
  await add(page, "Add something", "A number", "Strength");
  await done(page);
  await sheet(page).getByRole("spinbutton", { name: "Strength" }).fill("14");
  await edit(page);
  await menu(page, "Strength", "Remove");
  await add(page, "Add something", "A number", "Luck");
  await done(page);
  await expect(sheet(page).getByRole("spinbutton", { name: "Luck" })).toHaveValue("0");
});

test("names for numbers stay where they're written", async ({ page }) => {
  await sheetFor(page, "empty");
  await edit(page);
  await add(page, "Add something", "A number", "Skill");
  const names = sheet(page).getByRole("group", { name: "Names for numbers" }), more = () => sheet(page).getByRole("button", { name: "Add a name for a number" }).click();
  for (const [n, word] of [["3", "Good"], ["1", "Average"], ["12", "Mythical"]] as const) {
    await more();
    await names.getByRole("spinbutton").last().click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type(n);
    if (n === "12") await expect(names.getByRole("spinbutton").last()).toHaveValue("12");
    await names.getByRole("textbox").last().click();
    await page.keyboard.type(word);
  }
  await expect(names.getByRole("textbox")).toHaveCount(3);
  await saved(page);
  const parts = (await stored(page))[0]!.rules!["empty"]!.sheets[0]!.sections.flatMap((s) => s.parts);
  expect(parts.find((p) => p.name === "Skill")).toMatchObject({ words: { 1: "Average", 3: "Good", 12: "Mythical" } });
});

test("while something is broken the rest can still be named, and a space too many does no harm", async ({ page }) => {
  await sheetFor(page, "fifth", { strength: 16 });
  await edit(page);
  await menu(page, "Strength", "Remove");
  await page.getByRole("button", { name: "Remove it" }).click();
  await line(page, "Strength modifier").click();
  await field(page, "Name").fill("Brawn ");
  await expect(field(page, "Name")).toHaveValue("Brawn ");
  await formula(page).fill("3");
  await expect(field(page, "Name")).toHaveValue("Brawn");
  await field(page, "Name").fill("x".repeat(70));
  await expect(field(page, "Name")).toHaveAccessibleDescription("That can't be kept. It may be too long or too large.");
});
