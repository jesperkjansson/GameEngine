import { describe, expect, it } from "vitest";
import type { Part } from "./format";
import { blank } from "./blank";
import { addRow, chosenOf, removeRow, rowsOf, setValue, show, textOf } from "./sheet";
import { part, sheetWith, small } from "./testing";

const sheet = small().sheets[0]!;
const at = (values = blank(sheet)) => show(sheet, values);

describe("a new sheet", () => {
  it("has what each part starts with", () => {
    const s = at();
    expect(["might", "luck", "trained", "health", "mood", "doom"].map((id) => s.get(id))).toEqual([10, 0, 0, 5, 2, 0]);
    expect(rowsOf(blank(sheet), "gear").map((r) => r.values)).toEqual([{ what: "Rope", weight: 3 }]);
  });
  it("has its own rows: two sheets never share one", () => {
    expect(rowsOf(blank(sheet), "gear")[0]!.id).not.toBe(rowsOf(blank(sheet), "gear")[0]!.id);
  });
});

describe("what is worked out", () => {
  it("follows others, whatever order they stand in", () => {
    const s = at(setValue(blank(sheet), "might", 17));
    expect([s.get("bonus"), s.get("double")]).toEqual([3, 6]);
    expect(s.worked("bonus")).toEqual({ ok: true, value: 3 });
  });
  it("is worked out for each row, and the rows together", () => {
    const more = addRow(sheet, setValue(blank(sheet), "might", 14), "gear");
    const values = setValue(more.values, "weight", 4, { list: "gear", row: more.id });
    const s = at(values);
    expect(s.get("load")).toBe(7);
    expect(rowsOf(values, "gear").map((r) => s.get("gear.each", r))).toEqual([8, 10]);
    expect(s.get("gear.each")).toEqual([8, 10]);
  });
  it("sets how long a track is", () => {
    const s = at({ ...blank(sheet), might: 14, wounds: [0, 2] });
    expect([s.most("health"), s.most("mood"), s.most("might"), s.most("luck")]).toEqual([7, 8, 20, null]);
  });
  it("says so when it goes round in a circle, and the rest is right", () => {
    const circle = sheetWith(
      { id: "a", name: "A", type: "worked", formula: "{b} + 1" }, { id: "b", name: "B", type: "worked", formula: "{a} + 1" },
      { id: "c", name: "C", type: "worked", formula: "2" }, { id: "d", name: "D", type: "track", most: "{d}" });
    const s = show(circle, {});
    expect([s.get("a"), s.get("b"), s.get("c"), s.most("d")]).toEqual([null, null, 2, null]);
    expect(s.worked("a")).toEqual({ ok: false, why: "nothing" });
  });
  it("passes on why it can't be", () => {
    const s = show(sheetWith({ id: "a", name: "A", type: "worked", formula: "1 / 0" }, { id: "b", name: "B", type: "worked", formula: "{a} + 1" }, { id: "c", name: "C", type: "worked", formula: "1 +" }), {});
    expect([s.worked("a"), s.worked("b"), s.worked("c")]).toEqual([{ ok: false, why: "divided" }, { ok: false, why: "nothing" }, { ok: false, why: "unreadable" }]);
  });
  it("is quick with two hundred in a row, each from the one before", () => {
    const parts: Part[] = Array.from({ length: 200 }, (_, i) => ({ id: `p${i}`, name: `P${i}`, type: "worked", formula: i === 199 ? "1" : `{p${i + 1}} + {p${i + 1}} * 0 + 1` }));
    const from = performance.now();
    expect(show(sheetWith(...parts), {}).get("p0")).toBe(200);
    expect(performance.now() - from).toBeLessThan(50);
  });
});

describe("a value that doesn't fit", () => {
  it("is shown inside its limits, and kept as it was", () => {
    const values = { ...blank(sheet), might: 99, health: 40, mood: -50, doom: 9 };
    const s = at(values);
    expect(["might", "health", "mood", "doom"].map((id) => s.get(id))).toEqual([20, 10, -6, 6]);
    expect(values.might).toBe(99);
  });
  it("of another kind counts as not filled in", () => {
    const s = at({ ...blank(sheet), might: "strong", trained: 7, wounds: [0, 9, 0], gear: 3, story: 4 });
    expect([s.get("might"), s.get("trained"), s.get("wounds"), s.get("load")]).toEqual([10, 2, [0], 0]);
    expect(textOf({ story: 4 }, "story")).toBe("");
    expect(chosenOf({ wounds: "no" }, part(small(), "wounds", "choice"))).toEqual([]);
  });
  it("is nothing where there is no such part", () => expect([at().get("gone"), at().get("gear.gone"), at().get("story"), at().get("toString")]).toEqual([null, null, null, null]));
});

describe("rows", () => {
  it("are added, changed and taken away, each by itself", () => {
    const first = blank(sheet), { values, id } = addRow(sheet, first, "gear");
    expect(rowsOf(first, "gear")).toHaveLength(1);
    const named = setValue(values, "what", "Lamp", { list: "gear", row: id });
    expect(rowsOf(named, "gear").map((r) => r.values["what"])).toEqual(["Rope", "Lamp"]);
    expect(rowsOf(removeRow(named, "gear", rowsOf(named, "gear")[0]!.id), "gear").map((r) => r.values["what"])).toEqual(["Lamp"]);
  });
  it("end at two hundred", () => {
    let values = blank(sheet);
    for (let i = 0; i < 250; i++) values = addRow(sheet, values, "gear").values;
    expect(rowsOf(values, "gear")).toHaveLength(200);
  });
});
