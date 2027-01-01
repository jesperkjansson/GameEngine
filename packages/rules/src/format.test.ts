import { describe, expect, it } from "vitest";
import { checkRules } from "./check";
import { readRules, type Cell } from "./format";
import { changed, part, small } from "./testing";

describe("reading a rule set", () => {
  it("takes one that is right, as it is", () => expect(readRules(JSON.parse(JSON.stringify(small())))).toEqual({ ok: true, rules: small() }));
  it("knows what isn't one, and what is newer", () => {
    expect([null, 3, [], {}, { format: "gme-campaign" }].map(readRules)).toEqual(Array(5).fill({ ok: false, reason: "not-rules" }));
    expect(readRules({ ...small(), version: 2 })).toEqual({ ok: false, reason: "newer" });
  });
  it.each<[string, (r: ReturnType<typeof small>) => void]>([
    ["no licence", (r) => void (r.licence = " ")],
    ["no credit", (r) => void (r.credits = [])],
    ["a credit without a name", (r) => void (r.credits[0]!.author = "")],
    ["no sheet", (r) => void (r.sheets = [])],
    ["a die with no sides", (r) => void (part(r, "test", "roll").roll.dice[0]!.sides = 0)],
    ["a die with a thousand and one", (r) => void (part(r, "test", "roll").roll.dice[0]!.sides = 1001)],
    ["a name that is every object's own", (r) => void (part(r, "might").id = "constructor")],
    ["another", (r) => void (part(r, "might").id = "__proto__")],
    ["a name with a dot", (r) => void (part(r, "might").id = "a.b")],
    ["a part of no known kind", (r) => void ((part(r, "might") as { type: string }).type = "script")],
    ["a list in a list", (r) => void (part(r, "gear", "list").parts.push(part(r, "gear", "list") as unknown as Cell))],
    ["too many parts", (r) => void (r.sheets[0]!.sections[0]!.parts = Array.from({ length: 201 }, (_, i) => ({ id: `p${i}`, name: "P", type: "text" })))],
    ["a formula beyond length", (r) => void (part(r, "bonus", "worked").formula = "1".repeat(20_001))],
    ["a clock of a thousand", (r) => void (part(r, "doom", "clock").most = 1000)],
    ["a choice of nothing", (r) => void (part(r, "trained", "choice").options = [])],
  ])("refuses %s", (_, damage) => expect(readRules(changed(damage))).toEqual({ ok: false, reason: "broken" }));
  it("lets go of what it doesn't know", () => {
    const read = readRules({ ...small(), script: "alert(1)" });
    expect(read.ok && "script" in read.rules).toBe(false);
  });
});

describe("whether it hangs together", () => {
  const faults = (damage: (r: ReturnType<typeof small>) => void) => checkRules(changed(damage));
  it("does", () => expect(checkRules(small())).toEqual([]));
  it("names an id used twice", () => expect(faults((r) => void (part(r, "luck").id = "might"))).toContainEqual({ type: "twice", sheet: "Hero", id: "might" }));
  it("names a formula that can't be read", () => expect(faults((r) => void (part(r, "load", "worked").formula = "sum("))).toEqual([{ type: "formula", sheet: "Hero", part: "Load", problem: { type: "unfinished" } }]));
  it("names what isn't there", () => {
    expect(faults((r) => void (part(r, "health", "track").most = "{gone}"))).toEqual([{ type: "gone", sheet: "Hero", part: "Health", id: "gone" }]);
    expect(faults((r) => void (part(r, "test", "roll").roll.with = ["nope"]))).toEqual([{ type: "gone", sheet: "Hero", part: "Test", id: "nope" }]);
    expect(faults((r) => void (part(r, "test", "roll").roll.total = "{total}"))).toEqual([{ type: "gone", sheet: "Hero", part: "Test", id: "total" }]);
  });
  it("names the way round a circle", () => {
    expect(faults((r) => void (part(r, "bonus", "worked").formula = "{double} + 1"))).toEqual([{ type: "circle", sheet: "Hero", path: ["Double bonus", "Bonus", "Double bonus"] }]);
    expect(faults((r) => void (part(r, "health", "track").most = "{health} + 1"))).toEqual([{ type: "circle", sheet: "Hero", path: ["Health", "Health"] }]);
  });
  it("names one thing used as many, and many used as one", () => {
    expect(faults((r) => void (part(r, "load", "worked").formula = "{gear.weight} + 1"))).toEqual([{ type: "many", sheet: "Hero", part: "Load", id: "gear.weight" }]);
    expect(faults((r) => void (part(r, "load", "worked").formula = "{wounds}"))).toEqual([{ type: "many", sheet: "Hero", part: "Load", id: "wounds" }]);
  });
  it("names text used in a sum", () => expect(faults((r) => void (part(r, "load", "worked").formula = "{story} + 1"))).toEqual([{ type: "text", sheet: "Hero", part: "Load", id: "story" }]));
  it("names an asked thing or a die that has a part's id", () => expect(faults((r) => void (part(r, "test", "roll").roll.ask![1]!.id = "might"))).toContainEqual({ type: "twice", sheet: "Hero", id: "might" }));
});
