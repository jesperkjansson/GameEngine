import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { checkRules } from "./check";
import { formulaFrom } from "./edit";
import { LIMITS, readRules } from "./format";

/** What docs/making-rules.md says is so. */
const guide = readFileSync(new URL("../../../docs/making-rules.md", import.meta.url), "utf8");
const names = ["Hands", "Wits", "Conditions", "Gear: Weight", "Dice", "Difficulty", "It", "Total"].map((name, i) => ({ id: `n${i}`, name }));

it("has a file that works", () => {
  const read = readRules(JSON.parse(/```json\n([^]*?)```/.exec(guide)![1]!));
  expect(read.ok && checkRules(read.rules)).toEqual([]);
});
it("has formulas that work", () => {
  const all = [...guide.matchAll(/^ *\|(.+)\|$/gm)].flatMap((row) => [...row[1]!.matchAll(/`([^`]+)`/g)].map((m) => m[1]!)).filter((f) => /^[a-zA-Z\d-]/.test(f) && !/^(and|or|not)$/.test(f));
  expect(all.length).toBeGreaterThan(25);
  for (const text of all) expect(formulaFrom(text, names), text).toMatchObject({ ok: true });
});
it("has the right limits", () => expect(guide).toContain(`${LIMITS.sheets} kinds of sheet, ${LIMITS.sections} headings and ${LIMITS.parts} parts`));
