import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blank } from "./blank";
import { checkRules } from "./check";
import { throwDice, type Scope } from "./dice";
import { partsOf, readRules, type RollPart, type Rules, type Values } from "./format";
import { CREDITS } from "./credits";
import { SETS, loadSet } from "./sets";
import { rowsOf, show } from "./sheet";

const files = readdirSync(`${import.meta.dirname}/sets`).map((f) => f.replace(".json", ""));
const raw = (id: string) => JSON.parse(readFileSync(`${import.meta.dirname}/sets/${id}.json`, "utf8")) as Rules;
const hero = (rules: Rules, values: Values, sheet = 0) => show(rules.sheets[sheet]!, { ...blank(rules.sheets[sheet]!), ...values });
const rollOf = (rules: Rules, id: string, sheet = 0) => (partsOf(rules.sheets[sheet]!).find((p) => p.id === id) as RollPart).roll;
/** Dice that fall as told. */
const falls = (...sides: number[]) => () => { if (!sides.length) throw new Error("one die too many"); return sides.shift()! - 1; };

it("lists every file, and says of each what the file says", async () => {
  expect(SETS.map((s) => s.id).toSorted()).toEqual(files.toSorted());
  for (const set of SETS) {
    const rules = await loadSet(set.id);
    expect(set).toMatchObject({ name: rules.name, about: rules.about, licence: rules.licence });
    expect(rules.credits.map((c) => c.author).join(", ")).toContain(set.by);
    for (const c of rules.credits) expect(c.what === "The empty sheet" || CREDITS.some((x) => x.what === c.what && x.notice === c.notice)).toBe(true);
  }
});

describe.each(files)("%s", (id) => {
  it("is a rule set that hangs together, with nothing in it that is let go of", () => {
    const read = readRules(raw(id));
    expect(read).toEqual({ ok: true, rules: raw(id) });
    expect(checkRules(raw(id))).toEqual([]);
  });
  it("can be worked out from the start, all of it", () => {
    for (const sheet of raw(id).sheets) {
      const values = blank(sheet), shown = show(sheet, values);
      for (const part of partsOf(sheet)) {
        if (part.type === "worked") expect(shown.worked(part.id), part.name).toMatchObject({ ok: true });
        if (part.type === "track") expect(shown.most(part.id), part.name).toBeGreaterThan(0);
        if (part.type !== "list") continue;
        for (const row of rowsOf(values, part.id)) for (const cell of part.parts) if (cell.type === "worked") expect(shown.worked(`${part.id}.${cell.id}`, row)).toMatchObject({ ok: true });
      }
    }
  });
  it("has no roll with a result that can't come up", () => {
    for (const sheet of raw(id).sheets) {
      const shown = show(sheet, blank(sheet));
      for (const part of partsOf(sheet)) {
        if (part.type !== "roll") continue;
        const { roll } = part, seen = new Set<string>();
        // Each answer there is, and for numbers a few.
        for (let i = 0; i < 6000; i++) {
          const asked = Object.fromEntries((roll.ask ?? []).map((a, k) => [a.id, a.type === "choice" ? a.options[(i >> k) % a.options.length]!.value : a.start ?? [null, 0, 2, 12, 20, 3][(i + k) % 6]!]));
          const it = roll.with?.length ? roll.with[i % roll.with.length] : undefined;
          const list = it?.includes(".") ? rowsOf(blank(sheet), it.split(".")[0]!)[0] : undefined;
          if (it?.includes(".") && !list) continue;
          const t = throwDice(roll, { shown, it, row: list, asked });
          if (!t.ok) throw new Error(`${part.name}: ${t.why}`);
          for (const r of [t.result, ...t.notes]) if (r) seen.add(r.name);
        }
        const all = [...(roll.results ?? []), ...(roll.notes ?? [])].map((r) => r.name);
        if (!roll.with?.some((w) => w.includes("."))) expect([...seen].toSorted(), part.name).toEqual([...new Set(all)].toSorted());
      }
    }
  });
});

it("is nowhere called what we may not call it", () => {
  for (const id of files) expect(JSON.stringify(raw(id))).not.toMatch(/D&D|Dungeons|Forged in the Dark|Powered by Fate|Delve|Sundered/i);
});

describe("Fate", () => {
  const fate = raw("fate");
  it.each([[0, 3], [1, 4], [2, 4], [3, 6], [4, 6], [5, 6], [-2, 3]])("has at %i in Physique %i boxes of stress", (physique, boxes) => {
    const s = hero(fate, { physique });
    expect([s.most("physical"), s.most("mental")]).toEqual([boxes, 3]);
    expect(hero(fate, { will: physique }).most("mental")).toBe(boxes);
  });
  it.each<[Scope["asked"], string | undefined]>([[{ bonus: 0, aim: null }, undefined], [{ bonus: 0, aim: 4 }, "Fail"], [{ bonus: 0, aim: 3 }, "Tie"], [{ bonus: 2, aim: 3 }, "Succeed"], [{ bonus: 0, aim: 0 }, "Succeed with style"]])("with %j is %s", (asked, name) => {
    const t = throwDice(rollOf(fate, "skill-roll"), { shown: hero(fate, { fight: 2 }), it: "fight", asked }, falls(3, 3, 2, 1));
    expect(t).toMatchObject({ ok: true, total: 3 + (asked["bonus"] ?? 0) });
    expect(t.ok && t.result?.name).toBe(name);
    expect(t.ok && t.word).toBe(asked["bonus"] ? "Superb" : "Good");
  });
});

