import { describe, expect, it } from "vitest";
import { fairly, throwDice, type Scope } from "./dice";
import { rowsOf, type Roll } from "./format";
import { blank } from "./blank";
import { show } from "./sheet";
import { part, sheetWith, small } from "./testing";

/** Dice that fall as told: the sides, from 1. */
const falls = (...sides: number[]) => (n: number) => {
  const next = sides.shift();
  if (next === undefined || next > n) throw new Error(`asked for a d${n}, had ${next}`);
  return next - 1;
};
const sheet = sheetWith({ id: "skill", name: "Skill", type: "number" });
const scope = (it: number, asked: Scope["asked"] = {}): Scope => ({ shown: show(sheet, { skill: it }), it: "skill", asked });
const thrown = (roll: Roll, s: Scope, ...sides: number[]) => {
  const t = throwDice(roll, s, falls(...sides));
  if (!t.ok) throw new Error(t.why);
  return t;
};

describe("Fate", () => {
  const roll: Roll = {
    with: ["skill"], ask: [{ id: "aim", name: "Against", type: "number" }], dice: [{ id: "fate", count: "4", sides: "fate" }], total: "sum({fate}) + {it}", words: { "3": "Good", "0": "Mediocre" },
    results: [{ when: "not given({aim})", name: "" }, { when: "{total} < {aim}", name: "Fail" }, { when: "{total} = {aim}", name: "Tie" }, { when: "{total} - {aim} >= 3", name: "Style" }, { when: "1", name: "Succeed" }],
  };
  it("adds plus and minus to the skill, and has a word for it", () => {
    const t = thrown(roll, scope(2), 3, 3, 1, 2);
    expect(t.pools[0]!.dice.map((d) => d.value)).toEqual([1, 1, -1, 0]);
    expect([t.total, t.word, t.result?.name]).toEqual([3, "Good", ""]);
  });
  it.each([[4, "Fail"], [3, "Tie"], [1, "Succeed"], [0, "Style"]])("against %i is %s", (aim, name) => expect(thrown(roll, scope(2, { aim }), 3, 3, 1, 2).result?.name).toBe(name));
});

describe("Ironsworn", () => {
  const roll: Roll = {
    with: ["skill"], dice: [{ id: "action", count: "1", sides: 6 }, { id: "challenge", count: "2", sides: 10 }], total: "least(10, sum({action}) + {it})",
    results: [{ when: "{total} > highest({challenge})", name: "Strong hit" }, { when: "{total} > lowest({challenge})", name: "Weak hit" }, { when: "1", name: "Miss" }],
    notes: [{ when: "highest({challenge}) = lowest({challenge})", name: "A match" }],
  };
  it.each([[[5, 3, 6], 8, "Strong hit", 0], [[5, 8, 6], 8, "Weak hit", 0], [[5, 8, 9], 8, "Miss", 0], [[5, 8, 8], 8, "Miss", 1], [[6, 2, 2], 9, "Strong hit", 1]] as const)("%j is %i, %s", (sides, total, name, notes) => {
    const t = thrown(roll, scope(3), ...sides);
    expect([t.total, t.result?.name, t.notes.length]).toEqual([total, name, notes]);
  });
  it("is at most ten", () => expect(thrown(roll, scope(7), 6, 10, 10).total).toBe(10));
});

describe("Blades", () => {
  const roll: Roll = {
    with: ["skill"], dice: [{ id: "pool", count: "if({it} = 0, 2, {it})", sides: 6, keep: "if({it} = 0, -1, 0)" }],
    results: [{ when: "count({pool}, 6) >= 2", name: "Critical" }, { when: "highest({pool}) = 6", name: "Six" }, { when: "highest({pool}) >= 4", name: "Mixed" }, { when: "1", name: "Bad" }],
  };
  it.each([[0, [6, 6], "Six"], [0, [6, 3], "Bad"], [0, [5, 4], "Mixed"], [1, [6], "Six"], [3, [6, 1, 6], "Critical"], [3, [1, 5, 2], "Mixed"], [2, [3, 3], "Bad"]] as const)("with %i dice, %j is %s", (it, sides, name) => {
    const t = thrown(roll, scope(it), ...sides);
    expect([t.result?.name, t.total]).toEqual([name, null]);
  });
  it("marks the die that doesn't count, and only one of two alike", () => {
    expect(thrown(roll, scope(0), 5, 2).pools[0]!.dice).toEqual([{ value: 5, kept: false }, { value: 2, kept: true }]);
    expect(thrown(roll, scope(0), 4, 4).pools[0]!.dice.filter((d) => d.kept)).toHaveLength(1);
  });
});

describe("a d20", () => {
  const roll: Roll = {
    with: ["skill"], ask: [{ id: "way", name: "Roll", type: "choice", options: [{ name: "Plain", value: 0 }, { name: "Advantage", value: 1 }, { name: "Disadvantage", value: -1 }] }],
    dice: [{ id: "d20", count: "if({way} = 0, 1, 2)", sides: 20, keep: "{way}" }], total: "sum({d20}) + {it}", notes: [{ when: "sum({d20}) = 20", name: "A natural 20" }],
  };
  it("is one die, or the better or the worse of two", () => {
    expect(thrown(roll, scope(3, { way: 0 }), 12).total).toBe(15);
    expect(thrown(roll, scope(3, { way: 1 }), 12, 20)).toMatchObject({ total: 23, notes: [{ name: "A natural 20" }] });
    expect(thrown(roll, scope(3, { way: -1 }), 12, 20)).toMatchObject({ total: 15, notes: [] });
  });
});

describe("any roll", () => {
  const free: Roll = { ask: [{ id: "n", name: "Dice", type: "number" }, { id: "s", name: "Sides", type: "number" }], dice: [{ id: "d", name: "Dice", count: "{n}", sides: "{s}" }], total: "sum({d})" };
  const why = (asked: Scope["asked"]) => { const t = throwDice(free, { shown: show(sheet, {}), asked }, () => 0); return t.ok ? "ok" : t.why; };
  it("has any dice", () => expect(thrown(free, { shown: show(sheet, {}), asked: { n: 2, s: 12 } }, 12, 3)).toMatchObject({ total: 15, pools: [{ id: "d", name: "Dice", sides: 12 }] }));
  it.each([[{ n: 51, s: 6 }], [{ n: -1, s: 6 }], [{ n: 1.5, s: 6 }], [{ n: 1, s: 0 }], [{ n: 1, s: 1001 }]])("refuses %j", (asked) => expect(why(asked)).toBe("dice"));
  it("says when something wasn't filled in", () => expect(why({ n: 1, s: null })).toBe("nothing"));
  it("holds no dice without falling over", () => expect(why({ n: 0, s: 6 })).toBe("ok"));
  it("can be with a value in a row, and ask for others in it", () => {
    const game = small().sheets[0]!, values = { ...blank(game), might: 14 }, roll = structuredClone(part(small(), "test", "roll").roll);
    roll.total = "sum({pool}) + {it} + {gear.weight}";
    expect(thrown(roll, { shown: show(game, values), it: "gear.each", row: rowsOf(values, "gear")[0], asked: { extra: 0, aim: null } }, 5)).toMatchObject({ total: 5 + 8 + 3, result: null });
  });
});

it("falls fairly", () => {
  const n = 60_000, times = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) times[fairly(6)]!++;
  for (const t of times) expect(Math.abs(t / (n / 6) - 1)).toBeLessThan(0.05);
  expect(times.reduce((a, b) => a + b)).toBe(n);
});
