import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { chooseRules, editValues, giveSheet, type Campaign } from "@gme/core";
import { readRules, setValue, type Rules, type SetId, type Value } from "@gme/rules";
import { start } from "./helpers";
import { sample } from "./sample";

/** Ingrid's sheet, open. */
export async function sheetFor(page: Page, game: SetId, values: Record<string, Value> = {}, { sheet, change = (r) => r, styleId }: { sheet?: string; change?: (rules: Rules) => Rules; styleId?: string } = {}) {
  const c = { ...sample(), ...(styleId && { styleId }) }, id = c.ids["ingrid"]!, read = readRules(JSON.parse(readFileSync(`../../packages/rules/src/sets/${game}.json`, "utf8")));
  if (!read.ok) throw new Error(game);
  const rules = change(read.rules);
  let ready: Campaign = giveSheet(chooseRules(c, rules), id, sheet ?? rules.sheets[0]!.id);
  for (const [part, value] of Object.entries(values)) ready = editValues(ready, id, (v) => setValue(v, part, value));
  await start(page, ready, `&tab=people&entity=${id}`);
  await expect(page.getByRole("region", { name: "Sheet" })).toBeVisible();
}

/** The dice fall as told, counted from 0. */
export const falls = (page: Page, ...sides: number[]) =>
  page.evaluate((all) => {
    const real = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = ((into: Uint32Array) => (into instanceof Uint32Array && into.length === 1 && all.length ? ((into[0] = all.shift()!), into) : real(into))) as typeof crypto.getRandomValues;
  }, sides);
