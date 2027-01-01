import { expect, test, type Page } from "@playwright/test";
import { isNarrow, saved, start, stored } from "./helpers";
import { sample } from "./sample";

const c = sample();
const board = (page: Page) => page.getByRole("region", { name: "Board" });
const card = (page: Page, title: string) => board(page).getByRole("group", { name: title });
const now = async (page: Page) => (await stored(page))[0]!;

test.beforeEach(async ({ page }) => {
  await start(page, c);
  if (isNarrow(page)) await page.getByRole("button", { name: "Board" }).click();
  await expect(card(page, "Washed ashore")).toBeVisible();
});

test("shows every scene, with what's in it", async ({ page }) => {
  await expect(board(page).getByRole("group")).toHaveCount(6);
  await expect(card(page, "Washed ashore")).toContainText("The boat is gone, and no light shows the way.");
  await expect(card(page, "Washed ashore")).toContainText("1 person, 1 place, 1 secret");
  await expect(card(page, "The dark tower")).toContainText("1 person, 1 clue");
  await expect(board(page).getByText("if they search the beach")).toBeVisible();
});

test.describe("with a mouse", () => {
  test.skip(({ viewport }) => viewport!.width < 768);

  test("a card stays where it's put, in one step to undo", async ({ page }) => {
    const before = (await now(page)).scenes[c.ids["tide"]!]!.at;
    const box = (await card(page, "Low tide").boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 90, box.y + 90, { steps: 5 });
    await page.mouse.up();
    await saved(page);
    const after = (await now(page)).scenes[c.ids["tide"]!]!.at;
    expect(after.y).toBeGreaterThan(before.y + 30);
    await page.reload();
    await expect(card(page, "Low tide")).toBeVisible();
    expect((await now(page)).scenes[c.ids["tide"]!]!.at).toEqual(after);
  });

  test("a line is drawn from one card to another, and named", async ({ page }) => {
    await card(page, "Low tide").hover();
    const from = (await card(page, "Low tide").locator(".source").boundingBox())!;
    const to = (await card(page, "Light again").boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + 30, to.y + 30, { steps: 8 });
    await page.mouse.up();
    const when = board(page).getByRole("textbox", { name: "From Low tide to Light again: when?" });
    await expect(when).toBeFocused();
    await page.keyboard.type("if they wait");
    await page.keyboard.press("Enter");
    await expect(board(page).getByText("if they wait")).toBeVisible();
    await expect.poll(async () => (await now(page)).links.at(-1)).toMatchObject({ from: c.ids["tide"], to: c.ids["light"], when: "if they wait" });
  });

  test("double-clicking empty paper makes a scene there", async ({ page }) => {
    const box = (await board(page).boundingBox())!;
    await page.mouse.dblclick(box.x + 60, box.y + 60);
    await expect(page.getByRole("textbox", { name: "Title" })).toBeFocused();
    await page.keyboard.type("A new shore");
    await expect(card(page, "A new shore")).toBeVisible();
    await saved(page);
    const made = Object.values((await now(page)).scenes).find((s) => s.title === "A new shore")!;
    const ashore = (await now(page)).scenes[c.ids["ashore"]!]!;
    expect(made.at.y).toBeLessThan(ashore.at.y);
  });

  test("by keyboard alone: reach, move, open, delete, undo", async ({ page }) => {
    await card(page, "Washed ashore").focus();
    await page.keyboard.press("Tab");
    await expect(card(page, "The dark tower")).toBeFocused();
    const { x } = (await now(page)).scenes[c.ids["dark"]!]!.at;
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await now(page)).scenes[c.ids["dark"]!]!.at.x).toBe(x + 40);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("The dark tower");
    await card(page, "The dark tower").focus();
    await page.keyboard.press("Delete");
    await expect(card(page, "The dark tower")).toHaveCount(0);
    await saved(page);
    expect((await now(page)).links).toHaveLength(4);
    await page.keyboard.press("Control+z");
    await expect(card(page, "The dark tower")).toBeVisible();
    await saved(page);
    expect((await now(page)).links).toHaveLength(6);
  });
});

test("pressing a card opens its scene", async ({ page }) => {
  await card(page, "Low tide").click();
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Low tide");
});
