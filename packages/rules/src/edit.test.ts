import { describe, expect, it } from "vitest";
import { blank } from "./blank";
import { checkRules } from "./check";
import { LIMITS, partsOf, readRules, type Part, type Rules } from "./format";
import { addColumn, addPart, addSection, addSheet, editPart, editSection, editSheet, formulaFrom, formulaTo, movePart, moveSection, namesFor, newFault, rename, removePart, removeSection, removeSheet, turnInto, usedBy } from "./edit";
import { findPart, show } from "./sheet";
import { SETS, loadSet } from "./sets";
import { part, small } from "./testing";

const hero = (r: Rules) => r.sheets[0]!;
const ids = (r: Rules) => hero(r).sections.map((s) => s.parts.map((p) => p.id));
const good = (r: Rules) => { expect(readRules(r)).toEqual({ ok: true, rules: r }); expect(checkRules(r)).toEqual([]); return r; };
const TYPES = ["number", "text", "choice", "track", "clock", "worked", "list", "roll"] as const;

describe("adding", () => {
  it.each(TYPES)("makes a %s that works at once", (type) => {
    const { rules, id } = addPart(small(), "hero", "main", type, "Fresh");
    good(rules);
    expect(id).toBe("fresh");
    expect(ids(rules)[0]!.at(-1)).toBe("fresh");
    expect(show(hero(rules), blank(hero(rules))).get("fresh")).toEqual({ number: 0, text: null, choice: 0, track: 0, clock: 0, worked: 0, list: [], roll: null }[type]);
  });
  it.each(TYPES.slice(0, 6))("makes a column of %s", (type) => {
    const { rules, id } = addColumn(small(), "hero", "gear", type as "text", "Fresh");
    good(rules);
    expect(id).toBe("gear.fresh");
  });
  it("finds an id for any name, and never one that is taken", () => {
    const after = ["Might", "Styrka & Ära", "力", "It", "Constructor", "12 left", "x".repeat(60), "x".repeat(60), "pool", "extra"].reduce((r, name) => addPart(r, "hero", "main", "number", name).rules, small());
    good(after);
    expect(ids(after)[0]!.slice(10)).toEqual(["might-2", "styrka-ara", "part", "it-2", "constructor-2", "part-12-left", "x".repeat(40), `${"x".repeat(38)}-2`, "pool-2", "extra-2"]);
  });
  it("adds sections and sheets", () => {
    const section = addSection(small(), "hero", "Might"), sheet = addSheet(section.rules, "Ship");
    good(addPart(sheet.rules, "hero", section.id, "text", "Notes").rules);
    good(addPart(sheet.rules, sheet.id, sheet.rules.sheets[1]!.sections[0]!.id, "text", "Notes").rules);
    expect(sheet.rules.sheets.map((s) => s.name)).toEqual(["Hero", "Ship"]);
  });
  it("stops at what a file can hold", () => {
    let r = small();
    for (let i = 0; i < LIMITS.parts + 5; i++) r = addPart(r, "hero", "main", "text", "More").rules;
    for (let i = 0; i < 25; i++) r = addSection(r, "hero", "More").rules;
    for (let i = 0; i < 25; i++) r = addSheet(r, "More").rules;
    for (let i = 0; i < 25; i++) r = addColumn(r, "hero", "gear", "text", "More").rules;
    good(r);
    expect([partsOf(hero(r)).length, hero(r).sections.length, r.sheets.length, part(r, "gear", "list").parts.length]).toEqual([LIMITS.parts, LIMITS.sections, LIMITS.sheets, LIMITS.columns]);
  });
});

describe("changing", () => {
  it("renames without breaking what is worked out from it", () => {
    const r = good(editPart(rename(small(), "hero", "might", "Strength"), "hero", "gear.weight", { name: "Heft" }));
    expect(part(r, "might").name).toBe("Strength");
    expect(formulaTo(part(r, "bonus", "worked").formula, namesFor(hero(r), "bonus"))).toBe("down((Strength - 10) / 2)");
  });
  it("takes away what is set to nothing", () => expect(part(editPart(small(), "hero", "health", { start: undefined, hint: "Hm" }), "health")).toEqual({ id: "health", name: "Health", type: "track", most: "5 + {bonus}", hint: "Hm" }));
  it("turns any kind into any other, and keeps what both have", () => {
    for (const from of ["double", "might", "story", "trained", "wounds", "health", "mood", "doom", "gear.weight"]) for (const type of TYPES.slice(0, 6)) {
      const r = turnInto(small(), "hero", from, type as "text");
      expect(readRules(r)).toEqual({ ok: true, rules: r });
      expect(findPart(hero(r), from)).toMatchObject({ type, name: findPart(hero(small()), from)!.name });
    }
    expect(part(turnInto(small(), "hero", "might", "track"), "might")).toEqual({ id: "might", name: "Might", type: "track", least: 1, most: "20", start: 10 });
  });
  it("names sections and sheets", () => expect(editSheet(editSection(small(), "hero", "main", "First"), "hero", "Person").sheets[0]).toMatchObject({ id: "hero", name: "Person", sections: [{ title: "First" }, {}] }));
  it("does nothing where there is nothing", () => {
    const r = small();
    for (const after of [editPart(r, "hero", "none", { name: "x" }), editPart(r, "none", "might", { name: "x" }), movePart(r, "hero", "none", 1), removePart(r, "hero", "none"), removeSection(r, "hero", "none"), turnInto(r, "hero", "gear", "text"), addPart(r, "hero", "none", "text", "x").rules, addColumn(r, "hero", "might", "text", "x").rules]) expect(after).toEqual(r);
  });
});

describe("moving and removing", () => {
  it("moves a part past its neighbour, and into the next section", () => {
    expect(ids(movePart(small(), "hero", "might", -1))[0]!.slice(0, 2)).toEqual(["might", "double"]);
    expect(ids(movePart(small(), "hero", "doom", 1))[1]![0]).toBe("doom");
    expect(ids(movePart(small(), "hero", "gear", -1))[0]!.at(-1)).toBe("gear");
    expect(movePart(small(), "hero", "double", -1)).toEqual(small());
    expect(movePart(small(), "hero", "test", 1)).toEqual(small());
    expect(part(movePart(small(), "hero", "gear.each", -1), "gear", "list").parts.map((c) => c.id)).toEqual(["what", "each", "weight"]);
    expect(movePart(small(), "hero", "gear.what", -1)).toEqual(small());
    expect(moveSection(small(), "hero", "things", -1).sheets[0]!.sections.map((s) => s.id)).toEqual(["things", "main"]);
  });
  it("says who uses it", () => {
    const of = (...x: string[]) => usedBy(hero(small()), x);
    expect(of("might")).toEqual(["Bonus", "Test"]);
    expect(of("bonus")).toEqual(["Double bonus", "Health", "Gear: Each"]);
    expect(of("wounds")).toEqual(["Mood"]);
    expect(of("gear.weight")).toEqual(["Gear: Each", "Load"]);
    expect(of("gear")).toEqual(["Load", "Test"]);
    expect(of("story")).toEqual([]);
    expect(of("gear", "load", "test")).toEqual([]);
  });
  it("leaves no roll with something that is gone", () => {
    const r = removePart(removePart(small(), "hero", "might"), "hero", "gear");
    expect(readRules(r)).toEqual({ ok: true, rules: r });
    expect(part(r, "test", "roll").roll.with).toBeUndefined();
    expect(part(removePart(small(), "hero", "gear.each"), "test", "roll").roll.with).toEqual(["might"]);
    expect(part(removeSection(addPart(small(), "hero", "main", "text", "x").rules, "hero", "main"), "test", "roll").roll.with).toEqual(["gear.each"]);
  });
  it("keeps the last sheet, and a list's last column", () => {
    expect(removeSheet(small(), "hero")).toEqual(small());
    expect(removeSheet(addSheet(small(), "Ship").rules, "hero").sheets.map((s) => s.name)).toEqual(["Ship"]);
    const r = ["gear.each", "gear.weight", "gear.what"].reduce((r, id) => removePart(r, "hero", id), small());
    expect(part(r, "gear", "list").parts.map((c) => c.id)).toEqual(["what"]);
  });
});

describe("formulas by name", () => {
  const names = (id: string) => namesFor(hero(small()), id);
  const put = (id: string, formula: string) => newFault(small(), editPart(small(), "hero", id, { formula }));
  it("can be read and written", () => {
    expect(formulaFrom("down((might - 10) / 2)", names("bonus"))).toEqual({ ok: true, formula: "down(({might} - 10) / 2)" });
    expect(formulaFrom("Weight * 2 + Bonus", names("gear.each"))).toEqual({ ok: true, formula: "{gear.weight} * 2 + {bonus}" });
    expect(formulaFrom("sum(Gear: Weight)", names("load"))).toEqual({ ok: true, formula: "sum({gear.weight})" });
    expect(formulaFrom("given(Aim for) and Total >= Aim for", names("test"))).toEqual({ ok: true, formula: "given({aim}) and {total} >= {aim}" });
    expect(formulaFrom("Migth + 1", names("bonus"))).toEqual({ ok: false, problem: { type: "unknown", word: "Migth", like: "Might" } });
  });
  it("don't offer what can't be used: itself, rolls and plain text", () => {
    expect(names("bonus").map((n) => n.name)).toEqual(["Double bonus", "Might", "Luck", "Trained", "Wounds", "Health", "Mood", "Doom", "Gear: Weight", "Gear: Each", "Gear", "Load"]);
    expect(names("test").map((n) => n.name)).toEqual(expect.arrayContaining(["Extra", "Aim for", "Dice", "Total", "It"]));
  });
  it("tell two with one name apart, in the same way everywhere", () => {
    const r = rename(small(), "hero", "luck", "Might");
    expect(namesFor(hero(r), "bonus").slice(1, 3)).toEqual([{ id: "might", name: "Might" }, { id: "luck", name: "Might (2)" }]);
    expect(namesFor(hero(r), "might").slice(2, 3)).toEqual([{ id: "luck", name: "Might (2)" }]);
    expect(formulaFrom("might (2) + 1", namesFor(hero(r), "bonus"))).toEqual({ ok: true, formula: "{luck} + 1" });
  });
  it("aren't taken when they can't work, with the reason", () => {
    expect(put("bonus", "{might} + 1")).toBeNull();
    expect(put("bonus", "{double}")).toEqual({ type: "circle", sheet: "Hero", path: ["Double bonus", "Bonus", "Double bonus"] });
    expect(put("bonus", "{wounds} + 1")).toMatchObject({ type: "many", id: "wounds" });
    expect(put("bonus", "{story} + 1")).toMatchObject({ type: "text", id: "story" });
    expect(newFault(small(), turnInto(small(), "hero", "might", "text"))).toMatchObject({ type: "text", part: "Bonus" });
  });
  it.each(SETS.map((s) => s.id))("every formula of %s can be read by its names and written back", async (id) => {
    for (const sheet of (await loadSet(id)).sheets) for (const p of partsOf(sheet)) {
      const own: [string, string | undefined][] = p.type === "list" ? p.parts.map((c) => [`${p.id}.${c.id}`, c.type === "worked" ? c.formula : "most" in c ? String(c.most ?? "0") : undefined]) : [[p.id, p.type === "worked" ? p.formula : p.type === "roll" ? p.roll.total : undefined]];
      for (const [at, formula] of own) {
        if (formula === undefined) continue;
        const named = formulaTo(formula, namesFor(sheet, at)), back = formulaFrom(named, namesFor(sheet, at));
        expect(named).not.toMatch(/[{}]/);
        expect(back).toEqual({ ok: true, formula });
      }
    }
  });
});

it("any changes one after another leave something that can be opened", () => {
  let seed = 7;
  const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  let r = small();
  for (let i = 0; i < 600; i++) {
    const sheet = r.sheets[next(r.sheets.length)]!, sections = sheet.sections, all = partsOf(sheet);
    const p: Part | undefined = all[next(all.length || 1)], id = p?.type === "list" && next(2) ? `${p.id}.${p.parts[next(p.parts.length)]!.id}` : p?.id ?? "none", section = sections[next(sections.length || 1)]?.id ?? "none";
    r = [
      () => addPart(r, sheet.id, section, TYPES[next(8)]!, `Thing ${next(9)}`).rules, () => addPart(r, sheet.id, section, TYPES[next(8)]!, "").rules,
      () => addColumn(r, sheet.id, id, TYPES[next(6)] as "text", "Column").rules, () => turnInto(r, sheet.id, id, TYPES[next(6)] as "text"),
      () => movePart(r, sheet.id, id, next(2) ? 1 : -1), () => removePart(r, sheet.id, id), () => moveSection(r, sheet.id, section, 1),
      () => addSection(r, sheet.id, "S").rules, () => (next(4) ? r : removeSection(r, sheet.id, section)), () => (next(4) ? r : addSheet(r, "T").rules), () => (next(4) ? r : removeSheet(r, sheet.id)),
    ][next(11)]!();
    const read = readRules(r);
    expect(read.ok).toBe(true);
    expect(checkRules(r).filter((f) => f.type === "twice")).toEqual([]);
  }
});

it("new things don't take an id that someone has something under", () => {
  const r = small();
  expect(addPart(r, "hero", "main", "number", "Number", ["number", "number-2"]).id).toBe("number-3");
  expect(addSheet(r, "Ship", ["ship"]).id).toBe("ship-2");
  const list = addPart(r, "hero", "main", "list", "Gear");
  expect(addColumn(list.rules, "hero", list.id, "number", "Number", [`${list.id}.number`, "number-2"]).id).toBe(`${list.id}.number-2`);
});
it("what was broken before doesn't stop anything from being given a name", () => {
  const broken = removePart(small(), "hero", "might");
  expect(newFault(broken, rename(broken, "hero", "bonus", "Extra"))).toBeNull();
  expect(newFault(broken, editSheet(broken, "hero", "Person"))).toBeNull();
});
it("a space nobody sees in a name makes no difference in a formula", () => {
  const r = rename(small(), "hero", "might", " Great  might "), names = namesFor(r.sheets[0]!, "bonus");
  expect(formulaFrom("(Great might-10)/2", names)).toEqual({ ok: true, formula: "({might} - 10) / 2" });
  expect(formulaTo("{might} + 1", names)).toBe("Great might + 1");
});
