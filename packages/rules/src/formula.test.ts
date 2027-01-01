import { describe, expect, it } from "vitest";
import { parse, uses, work, write, type Got, type Names, type Tree } from "./formula";

const names: Names = [{ id: "str", name: "Strength" }, { id: "hand", name: "Hand" }, { id: "sleight", name: "Sleight of Hand" }, { id: "attacks.bonus", name: "Attacks: Bonus" }, { id: "ac", name: "Armour-class (worn)" }];
const tree = (text: string, known?: Names): Tree => {
  const r = parse(text, known);
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r.tree;
};
const value = (text: string, all: Record<string, Got> = {}) => work(tree(text), (id) => (Object.hasOwn(all, id) ? all[id]! : null));

describe("working out", () => {
  it.each([
    ["1 + 2 * 3", 7], ["(1 + 2) * 3", 9], ["10 - 4 - 3", 3], ["-3 + 1", -2], ["2 - -3", 5], ["7 / 2", 3.5], ["down(7 / 2)", 3], ["down(-1 / 2)", -1], ["up(7 / 2)", 4],
    ["least(3, 1, 2)", 1], ["most(3, 1, 2)", 3], ["if(2 > 1, 5, 6)", 5], ["if(2 < 1, 5, 6)", 6], ["2 = 2 and not 1 > 2", 1], ["3 <> 3 or 0", 0], ["2 >= 2", 1], ["3 <= 2", 0],
    ["0.5 + 0.25", 0.75], ["0.1 + 0.2 = 0.3", 1], [".5", 0.5], ["DOWN(1.5)", 1],
  ])("%s is %s", (text, is) => expect(value(text)).toEqual({ ok: true, value: is }));
  it("works out only the side it needs", () => {
    expect(value("if(0, 1/0, 3)")).toEqual({ ok: true, value: 3 });
    expect(value("0 and 1/0")).toEqual({ ok: true, value: 0 });
    expect(value("1 or 1/0")).toEqual({ ok: true, value: 1 });
  });
  it("counts, sums and compares many", () => {
    const all = { c: [9, 3], none: [] };
    expect(["highest({c})", "lowest({c})", "sum({c})", "count({c})", "count({c}, 9)", "sum({none})", "count({none})"].map((f) => value(f, all))).toEqual([9, 3, 12, 2, 1, 0, 0].map((n) => ({ ok: true, value: n })));
    expect(value("highest({none})", all)).toEqual({ ok: false, why: "nothing" });
    expect(value("{c} + 1", all)).toEqual({ ok: false, why: "not-a-number" });
    expect(value("sum({one})", { one: 4 })).toEqual({ ok: true, value: 4 });
  });
  it("says so when it can't be worked out", () => {
    expect(value("1 / 0")).toEqual({ ok: false, why: "divided" });
    expect(value("{gone} + 1")).toEqual({ ok: false, why: "nothing" });
    expect(value("1000000 * 1000000")).toEqual({ ok: false, why: "too-large" });
  });
  it("knows whether something was given", () => {
    expect(value("given({x})")).toEqual({ ok: true, value: 0 });
    expect(value("given({x})", { x: 0 })).toEqual({ ok: true, value: 1 });
    expect(value("given({x}) and {x} > 1")).toEqual({ ok: true, value: 0 });
  });
});

describe("names", () => {
  it("are used as people write them, the longest first, whatever their capitals", () => {
    expect(uses(tree("sleight of hand + HAND", names))).toEqual(["sleight", "hand"]);
    expect(uses(tree("sum(Attacks: Bonus) + Armour-class (worn) - 1", names))).toEqual(["attacks.bonus", "ac"]);
  });
  it("aren't found inside other words", () => expect(parse("Handy + 1", names)).toMatchObject({ ok: false, at: 0, problem: { type: "unknown", word: "Handy", like: "Hand" } }));
  it("are suggested when nearly right", () => {
    expect(parse("1 + Strenght", names)).toEqual({ ok: false, at: 4, problem: { type: "unknown", word: "Strenght", like: "Strength" } });
    expect(parse("Charisma", names)).toEqual({ ok: false, at: 0, problem: { type: "unknown", word: "Charisma" } });
  });
  it("can change without changing what is meant", () => {
    const kept = write(tree("down((Strength - 10) / 2)", names));
    expect(kept).toBe("down(({str} - 10) / 2)");
    expect(write(tree(kept), [{ id: "str", name: "Might" }])).toBe("down((Might - 10) / 2)");
  });
  it("may be the same as a function or a word of the language", () => {
    const odd: Names = [{ id: "a", name: "Most" }, { id: "b", name: "Not" }, { id: "c", name: "constructor" }];
    expect(uses(tree("Most + Not + constructor", odd))).toEqual(["a", "b", "c"]);
    expect(value("most(1, 2)")).toEqual({ ok: true, value: 2 });
  });
  it("that would be read as something else are written as ids", () => {
    const odd: Names = [{ id: "a", name: "Not" }, { id: "b", name: "Luck" }, { id: "c", name: "luck" }];
    for (const text of ["not {b}", "{b} + {c}", "{a} + 1"]) expect(tree(write(tree(text), odd), odd)).toEqual(tree(text));
  });
  it("may begin with a word of the language", () => expect(uses(tree("Not a hope + If only", [{ id: "a", name: "Not a hope" }, { id: "b", name: "If only" }]))).toEqual(["a", "b"]));
  it("of several words are suggested too", () => expect(parse("Sleight of Hnad + 1", names)).toMatchObject({ problem: { word: "Sleight of Hnad", like: "Sleight of Hand" } }));
  it("that are gone are still shown, so nothing is lost", () => expect(write(tree("{old} + 1"), names)).toBe("{old} + 1"));
});

it.each(["1 + 2 * 3", "(1 + 2) * 3", "1 - (2 - 3)", "-(1 + 2)", "not (1 and 0)", "if({a} >= 2, 1, {b.c} / 2)", "1 - 2 - 3", "(1 = 2) = 0", "- -1"])("%s reads the same after it's written", (text) => {
  const first = tree(text);
  expect(tree(write(first))).toEqual(first);
});

describe("mistakes", () => {
  it.each([
    ["", "unfinished"], ["1 +", "unfinished"], ["(1", "bracket"], ["1)", "unexpected"], ["1 2", "unexpected"], ["least()", "unexpected"], ["if(1, 2)", "arguments"], ["down(1, 2)", "arguments"],
    ["@", "unexpected"], ["{x", "unexpected"], ["1 + ".repeat(250) + "1", "too-long"], ["x".repeat(20_001), "too-long"], [`${"(".repeat(30)}1${")".repeat(30)}`, "too-deep"], [`${"-".repeat(200)}1`, "too-deep"], ["nothing", "unknown"], ["1 < 2 < 3", "unexpected"],
    ["sum(1 + 2)", "arguments"],
  ])("says what is wrong with %s", (text, type) => expect(parse(text)).toMatchObject({ ok: false, problem: { type } }));
  it("never throws, whatever it's given", () => {
    const pieces = ["1", "0", ".", "+", "-", "*", "/", "(", ")", ",", "<", ">", "=", "{a}", "{", "}", "if", "sum", "down", "not", "and", "or", "given", " ", "Strength", "é", "__proto__"];
    let n = 7;
    for (let i = 0; i < 2000; i++) {
      let text = "";
      for (let k = 0; k < 1 + (i % 12); k++) text += pieces[(n = (n * 48271) % 2147483647) % pieces.length];
      const r = parse(text, names);
      if (r.ok) {
        work(r.tree, () => [1, 2]);
        expect(parse(write(r.tree))).toEqual(r);
      } else expect(r.at).toBeGreaterThanOrEqual(0);
    }
  });
});
