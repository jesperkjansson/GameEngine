import { addLink, addScene, editScene, type Campaign } from "@gme/core";
import { expect, test, type Page } from "@playwright/test";
import { isNarrow, start } from "./helpers";
import { sample } from "./sample";

/** The longest the page may be busy with one thing, in ms, on a processor four times slower than this one. */
const LIMIT = 100;

function big(): Campaign {
  const s = sample(), body = s.scenes[s.ids["ashore"]!]!.body;
  let c: Campaign = { ...s, styleId: "pixel" }, last = s.ids["light"]!;
  for (let i = 6; i < 300; i++) {
    const added = addScene(c, c.chapters[i % 2]!.id, { at: { x: (i % 20) * 320, y: 400 + Math.floor(i / 20) * 260 } });
    c = addLink(editScene(added.campaign, added.id, { title: `Scene ${i}`, summary: "Someone is awake upstairs, and the light is out.", body }), last, added.id, i % 3 ? "" : "if they ask");
    last = added.id;
  }
  return c;
}

/** Does it three times and gives the middle one's longest step: a computer with other things to do is slow now and then. */
async function longest(page: Page, act: () => Promise<unknown>): Promise<number> {
  const cdp = await page.context().newCDPSession(page), all: number[] = [];
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  for (let i = 0; i < 3; i++) {
    const before = await page.evaluate(() => performance.now());
    await act();
    await page.waitForTimeout(300);
    all.push(await page.evaluate((from) => Math.max(0, ...(window as unknown as { busy: PerformanceEntry[] }).busy.filter((e) => e.startTime >= from).map((e) => e.duration)), before));
  }
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  return Math.round(all.toSorted((a, b) => a - b)[1]!);
}

test("a table with 300 scenes is quick on a slow computer", async ({ page }) => {
  test.skip(isNarrow(page), "the board is the same");
  test.setTimeout(60_000);
  // Steps of 50 ms and more are told of by the browser itself.
  await page.addInitScript(() => {
    const busy: PerformanceEntry[] = ((window as unknown as { busy: PerformanceEntry[] }).busy = []);
    new PerformanceObserver((list) => void busy.push(...list.getEntries())).observe({ type: "longtask", buffered: true });
  });
  await start(page, big());
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await page.waitForTimeout(1500);
  const box = (await page.locator(".react-flow").boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
  const took = {
    zoom: await longest(page, async () => { await page.mouse.move(x, y); for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(40); } }),
    move: await longest(page, async () => { await page.mouse.move(box.x + 6, box.y + 6); await page.mouse.down(); for (let i = 0; i < 10; i++) { await page.mouse.move(box.x + 6 + i * 9, box.y + 6 + i * 7); await page.waitForTimeout(25); } await page.mouse.up(); }),
    open: await longest(page, async () => { const n = page.locator(".react-flow__node").nth(20 + Math.floor(Math.random() * 20)); await n.evaluate((el: HTMLElement) => el.click()); }),
  };
  console.log(JSON.stringify(took));
  for (const [what, ms] of Object.entries(took)) expect.soft(ms, what).toBeLessThanOrEqual(LIMIT);
});
