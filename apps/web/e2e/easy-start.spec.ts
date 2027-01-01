import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { isNarrow, saved, stored } from "./helpers";

// The design's own measure: "a story they can play within ten minutes, without meeting an empty page".

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const title = (page: Page) => page.getByRole("textbox", { name: "Title" });

/** From the first scene to the last, by what each leads to. */
async function walk(page: Page) {
  const seen: string[] = [];
  for (;;) {
    await expect(title(page)).not.toHaveValue(seen.at(-1) ?? "");
    seen.push(await title(page).inputValue());
    await expect(page.getByRole("list", { name: "Still to decide" })).toBeVisible();
    const way = page.getByRole("button", { name: /^Open / }).last();
    if (!(await way.count())) return seen;
    await way.click();
  }
}

const METHODS = [["One evening's adventure", 6, 5], ["A villain with a plan", 7, 4], ["A mystery", 7, 3], ["Three acts", 8, 7]] as const;
for (const [method, questions, steps] of METHODS) {
  test(`a stranger writes with "${method}"`, async ({ page }) => {
    await page.goto("/");
    await press(page, "New campaign");
    await page.getByRole("button", { name: new RegExp(`^${method}`) }).click();
    await page.getByRole("button", { name: /^Fantasy/ }).click();
    await press(page, "Begin");
    for (let i = 1; i <= questions; i++) {
      await expect(page.getByText(`Question ${i} of ${questions}`)).toBeVisible();
      const fields = page.getByRole("textbox"), count = await fields.count();
      for (let n = 0; n < count; n++) await fields.nth(n).fill(`Answer ${i}${"abc"[n]!}, in my words`);
      await press(page, "Next");
    }
    await page.getByLabel("Name your campaign").fill("My story");
    await press(page, "Open the story");
    expect(await walk(page)).toHaveLength(steps);
    await saved(page);
    const all = JSON.stringify((await stored(page))[0]);
    for (let i = 1; i <= questions; i++) expect(all).toContain(`Answer ${i}a`);
  });
}

test("surprise me takes a handful of presses, and works without a connection", async ({ page, context }) => {
  await page.goto("/new");
  await page.getByRole("button", { name: /^Three acts/ }).click();
  await page.getByRole("button", { name: /^Space/ }).click();
  await press(page, "Begin");
  await expect(page.getByText("Question 1 of 8")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Roll an idea" }).click();
  await expect(page.getByRole("textbox")).not.toHaveValue("");
  await press(page, "Surprise me");
  await press(page, "Open the story");
  expect(await walk(page)).toHaveLength(7);
  await page.getByRole("textbox", { name: "What happens" }).click();
  await page.keyboard.type("And so it ends.");
  await saved(page);
  if (isNarrow(page)) { await press(page, "Close the scene"); await press(page, "Board"); }
  await expect(page.getByTestId("rf__wrapper")).toBeVisible();
});

test("the credits name everyone whose ideas the die has, in their own words", async ({ page }) => {
  await page.goto("/credits");
  const ideas = page.getByRole("region", { name: "The die's ideas" });
  for (const kind of ["fantasy", "space", "mystery", "horror"]) {
    const { credits } = JSON.parse(readFileSync(`${import.meta.dirname}/../../../packages/starts/src/tables/${kind}.json`, "utf8")) as { credits: { what: string; author: string; licence: string; source: string; notice?: string; changes?: string; own?: boolean }[] };
    for (const c of credits.filter((x) => !x.own)) {
      const row = ideas.getByRole("listitem").filter({ has: page.getByRole("link", { name: c.what, exact: true }) });
      await expect(row).toContainText(c.author);
      await expect(row).toContainText(c.licence);
      await expect(row).toContainText(c.notice!);
      await expect(row).toContainText(c.changes!);
      await expect(row.getByRole("link", { name: c.what, exact: true })).toHaveAttribute("href", c.source);
    }
  }
});
