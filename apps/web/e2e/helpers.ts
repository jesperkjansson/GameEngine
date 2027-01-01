import { expect, type Page } from "@playwright/test";
import type { Campaign } from "@gme/core";

export async function newCampaign(page: Page, name = "The Skarv light") {
  await page.goto("/");
  await page.getByRole("button", { name: "New campaign" }).click();
  await page.getByRole("button", { name: "Start empty" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Campaign name" })).toHaveValue(name);
}

export const saved = (page: Page) => expect(page.getByTestId("status")).toHaveText("Saved");
export const isNarrow = (page: Page) => page.viewportSize()!.width < 768;
export const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

/** The campaign as the browser has stored it. */
export const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Campaign[]>((done, fail) => {
        const open = indexedDB.open("gme");
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction("campaigns").objectStore("campaigns").getAll();
          all.onsuccess = () => { open.result.close(); done(all.result as Campaign[]); };
        };
      }),
  );

/** Puts a ready campaign in the browser and opens it. */
export async function start(page: Page, campaign: Campaign, query = "") {
  await page.goto("/");
  await page.getByLabel("Open a file").setInputFiles({ name: "x.campaign.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(campaign)) });
  await expect(page.getByTestId("status")).toBeVisible();
  if (query) await page.goto(`/c?id=${campaign.id}${query}`);
}
