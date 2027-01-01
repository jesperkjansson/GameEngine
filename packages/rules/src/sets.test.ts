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
      // Someone new, someone with a little of everything, and someone at their lowest.
      const low = Object.fromEntries(partsOf(sheet).flatMap((p) => ((p.type === "number" || p.type === "track") && p.least !== undefined ? [[p.id, p.least]] : [])));
      const few = { ...blank(sheet), ...Object.fromEntries(partsOf(sheet).flatMap((p) => (p.type === "number" || p.type === "track" ? [[p.id, ("start" in p && p.start) || 2]] : []))) };
      const these = [show(sheet, blank(sheet)), show(sheet, few), show(sheet, { ...blank(sheet), ...low })];
      for (const part of partsOf(sheet)) {
        if (part.type !== "roll") continue;
        const { roll } = part, seen = new Set<string>();
        // Each answer there is, and for numbers a few.
        for (let i = 0; i < 6000; i++) {
          const asked = Object.fromEntries((roll.ask ?? []).map((a, k) => [a.id, a.type === "choice" ? a.options[(i >> (k * 2)) % a.options.length]!.value : a.start ?? [null, 0, 2, 12, 20, 3][(i + k) % 6]!]));
          const it = roll.with?.length ? roll.with[i % roll.with.length] : undefined;
          const list = it?.includes(".") ? rowsOf(blank(sheet), it.split(".")[0]!)[0] : undefined;
          if (it?.includes(".") && !list) continue;
          const t = throwDice(roll, { shown: these[[0, 1, 1, 2, 1][i % 5]!]!, it, row: list, asked });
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
  for (const id of files) expect(JSON.stringify(raw(id))).not.toMatch(/D&D|Dungeons|Forged in the Dark|Powered by Fate|Delve|Sundered|Duskvol|Duskwall|Doskvol/i);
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

const named = (t: ReturnType<typeof throwDice>) => (t.ok ? [t.total, t.result?.name ?? null, ...t.notes.map((n) => n.name)] : t.why);

describe.each(["ironsworn", "starforged"])("%s", (id) => {
  const game = raw(id), troubles = id === "ironsworn" ? ["conditions", "banes", "burdens"] : ["misfortunes", "lasting", "burdens"];
  const action = (values: Values, it: string, adds: number, ...dice: number[]) => named(throwDice(rollOf(game, "action-roll"), { shown: hero(game, values), it, asked: { adds } }, falls(...dice)));
  it.each([[0, 10, 2], [1, 9, 1], [2, 8, 0], [3, 7, 0]])("with %i troubles has at most %i momentum, and goes back to %i", (n, most, reset) => {
    const s = hero(game, { ...Object.fromEntries(troubles.slice(0, n).map((t) => [t, [0]])), momentum: 10 });
    expect([s.most("momentum"), s.get("momentum"), s.get("reset")]).toEqual([most, most, reset]);
  });
  it("starts as it should", () => expect(["momentum", "health", "spirit", "supply"].map((x) => hero(game, {}).get(x))).toEqual([2, 5, 5, 5]));
  it("counts no score above 10", () => expect(action({ heart: 3 }, "heart", 5, 4, 10, 9)).toEqual([10, "Weak hit"]));
  it("has to beat each die, not equal it", () => {
    expect(action({ iron: 2 }, "iron", 0, 4, 5, 3)).toEqual([6, "Strong hit"]);
    expect(action({ iron: 2 }, "iron", 0, 4, 6, 3)).toEqual([6, "Weak hit"]);
    expect(action({ iron: 2 }, "iron", 0, 4, 6, 9)).toEqual([6, "Miss"]);
    expect(action({ iron: 2 }, "iron", 0, 4, 2, 2)).toEqual([6, "Strong hit", "Match"]);
  });
  it("lets momentum below nothing take away the die it's like", () => {
    expect(action({ wits: 2, momentum: -4 }, "wits", 1, 4, 2, 9)).toEqual([3, "Weak hit", "The action die doesn't count"]);
    expect(action({ wits: 2, momentum: -4 }, "wits", 1, 5, 2, 9)[0]).toBe(8);
    expect(action({ wits: 2, momentum: 4 }, "wits", 1, 4, 2, 9)[0]).toBe(7);
  });
  it("rolls progress by its full boxes", () => {
    const row = { id: "v", values: { progress: 23 } }, shown = hero(game, { vows: [row] });
    expect(named(throwDice(rollOf(game, "progress-roll"), { shown, it: "vows.progress", row, asked: {} }, falls(4, 5)))).toEqual([5, "Weak hit"]);
  });
});
it("counts a vehicle's troubles only for who is aboard", () => {
  const of = (aboard: number) => hero(raw("starforged"), { vehicle: [0, 1], aboard }).most("momentum");
  expect([of(0), of(1)]).toEqual([10, 8]);
});

describe("Blades", () => {
  const blades = raw("blades");
  const roll = (id: string, values: Values, it: string | undefined, asked: Scope["asked"], ...dice: number[]) => named(throwDice(rollOf(blades, id), { shown: hero(blades, values), it, asked }, falls(...dice)));
  it("has as much of an attribute as actions with a dot", () => {
    const s = hero(blades, { hunt: 3, study: 1, prowl: 2 });
    expect(["insight", "prowess", "resolve"].map((a) => s.get(a))).toEqual([2, 1, 0]);
  });
  it("reads the highest", () => {
    const act = (...dice: number[]) => roll("action-roll", { prowl: dice.length }, "prowl", { position: 1, bonus: 0 }, ...dice)[1];
    expect([act(6, 6, 1), act(6, 5), act(5, 1), act(4), act(3, 3)]).toEqual(["Critical", "6: you do it", "4/5: you do it, but there's a consequence", "4/5: you do it, but there's a consequence", "1-3: things go badly"]);
  });
  it("says what the position says", () => {
    expect(roll("action-roll", { prowl: 1 }, "prowl", { position: 0, bonus: 0 }, 4)[1]).toBe("4/5: you hesitate");
    expect(roll("action-roll", { prowl: 1 }, "prowl", { position: 2, bonus: 0 }, 1)[1]).toBe("1-3: it's the worst outcome");
  });
  it("throws two and keeps the lowest with no dice, and is never critical then", () => {
    expect(roll("action-roll", {}, "prowl", { position: 1, bonus: 0 }, 6, 6)[1]).toBe("6: you do it");
    expect(roll("action-roll", {}, "prowl", { position: 1, bonus: 0 }, 6, 2)[1]).toBe("1-3: things go badly");
    expect(roll("action-roll", { prowl: 1 }, "prowl", { position: 1, bonus: -2 }, 6, 2)[1]).toBe("1-3: things go badly");
  });
  it("costs 6 stress less the highest to resist", () => {
    expect(roll("resistance-roll", { hunt: 1, study: 1 }, "insight", { extra: 0 }, 2, 4)).toEqual([2, "Take this much stress"]);
    expect(roll("resistance-roll", { hunt: 1, study: 1 }, "insight", { extra: 0 }, 6, 6)).toEqual([0, "Critical"]);
  });
  it("clears stress by the weakest attribute, and can clear too much", () => {
    expect(roll("vice-roll", { hunt: 1, prowl: 1, stress: 5 }, undefined, { more: 0 }, 5, 3)).toEqual([3, "Clear this much stress"]);
    expect(roll("vice-roll", { hunt: 1, prowl: 1, sway: 1, stress: 3 }, undefined, { more: 0 }, 5)).toEqual([5, "You overindulge"]);
  });
  it("has a crew that starts as it should, needs less rep with turf, and keeps more coin with a vault", () => {
    const crew = (v: Values) => hero(blades, v, 1);
    expect([crew({}).get("tier"), crew({}).get("hold"), crew({}).most("rep"), crew({ turf: 6 }).most("rep"), crew({}).most("coins")]).toEqual([0, 0, 12, 6, 4]);
    expect([1, 2].map((vault) => crew({ vault }).most("coins"))).toEqual([8, 16]);
    const rows = [{ id: "g", values: { kind: 0 } }, { id: "e", values: { kind: 1 } }];
    expect(rows.map((r) => crew({ tier: 2, cohorts: rows }).get("cohorts.quality", r))).toEqual([2, 3]);
  });
});

describe("Fifth edition", () => {
  const fifth = raw("fifth");
  const roll = (id: string, values: Values, it: string | undefined, asked: Scope["asked"], ...dice: number[]) => named(throwDice(rollOf(fifth, id), { shown: hero(fifth, values), it, asked }, falls(...dice)));
  const plain = { how: 0, plus: 0, aim: null };
  it.each([[1, -5], [8, -1], [10, 0], [11, 0], [20, 5], [30, 10]])("has at %i a modifier of %i", (strength, n) => expect(hero(fifth, { strength }).get("strength-mod")).toBe(n));
  it.each([[1, 2], [4, 2], [5, 3], [9, 4], [13, 5], [17, 6], [20, 6]])("has at level %i a bonus of %i", (level, n) => expect(hero(fifth, { level }).get("proficiency")).toBe(n));
  it("adds it once for the trained, twice for the expert", () => {
    const of = (trained: number) => hero(fifth, { level: 5, dexterity: 16, "stealth-trained": trained }).get("stealth");
    expect([of(0), of(1), of(2)]).toEqual([3, 6, 9]);
    expect(hero(fifth, { wisdom: 14, "wisdom-trained": 1 }).get("wisdom-save")).toBe(4);
  });
  it("notices without trying, and makes spells hard to resist", () => {
    expect(hero(fifth, { wisdom: 14, "perception-trained": 1 }).get("passive")).toBe(14);
    const caster = hero(fifth, { level: 5, intelligence: 18, casting: 1 });
    expect([caster.get("spell-dc"), caster.get("spell-attack")]).toEqual([15, 7]);
  });
  it("keeps the best with advantage, the worst without", () => {
    expect(roll("check", { strength: 16 }, "strength-mod", { ...plain, how: 1 }, 4, 15)).toEqual([18, null]);
    expect(roll("check", { strength: 16 }, "strength-mod", { ...plain, how: -1, aim: 10 }, 4, 15)).toEqual([7, "Failure"]);
    expect(roll("check", { strength: 16 }, "strength-mod", { ...plain, aim: 10 }, 7)).toEqual([10, "Success"]);
  });
  it("is worse when exhausted", () => expect(roll("check", { exhaustion: 2 }, "strength-mod", plain, 12)).toEqual([8, null]));
  it("points out a 20 and a 1, which decide an attack", () => {
    expect(roll("check", {}, "strength-mod", { ...plain, aim: 30 }, 20)).toEqual([20, "Failure", "A natural 20"]);
    const row = { id: "a", values: { bonus: 5, dice: 2, die: 2, plus: 3 } }, at = hero(fifth, { attacks: [row] });
    const attack = (d: number, aim: number | null) => named(throwDice(rollOf(fifth, "attack"), { shown: at, it: "attacks.bonus", row, asked: { ...plain, aim } }, falls(d)));
    expect([attack(20, 40), attack(1, 2), attack(10, 15), attack(9, 15), attack(9, null)]).toEqual([[25, "Critical hit"], [6, "Miss"], [15, "Hit"], [14, "Miss"], [14, null]]);
    const damage = (critical: number, ...d: number[]) => named(throwDice(rollOf(fifth, "damage"), { shown: at, it: "attacks.plus", row, asked: { critical } }, falls(...d)));
    expect([damage(1, 8, 1), damage(2, 1, 2, 3, 4)]).toEqual([[12, null], [13, null]]);
  });
  it("is a matter of 10 or more at death's door", () => {
    const save = (d: number) => roll("death-save", {}, undefined, {}, d)[1];
    expect([save(1), save(9), save(10), save(20)]).toEqual(["Two failures", "A failure", "A success", "You regain 1 Hit Point"]);
  });
});
