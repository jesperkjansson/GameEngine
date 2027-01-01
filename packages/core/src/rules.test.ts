import { describe, expect, it } from "vitest";
import { loadSet, rowsOf, setValue, type Rules, type Values } from "@gme/rules";
import { newCampaign, parseCampaign, type Campaign } from "./campaign";
import { toMarkdown } from "./markdown";
import { addEntity, editEntity } from "./ops";
import { chooseRules, editOptions, editRules, editValues, giveSheet, rulesOf, sheetOf, usedIds, usedSheets } from "./rules";
import { playerView } from "./text";

const game = (id: string): Rules => ({
  format: "gme-rules", version: 1, id, name: `Game ${id}`, about: "", licence: "CC0", credits: [{ what: "All", author: "Nobody", source: "https://example.com", licence: "CC0" }],
  sheets: [
    { id: "hero", name: "Hero", sections: [{ id: "a", title: "First", parts: [
      { id: "might", name: "Might", type: "number", start: 3 },
      { id: "gear", name: "Gear", type: "list", parts: [{ id: "what", name: "What", type: "text" }], start: [{ what: "Rope" }] },
    ] }] },
    { id: "crew", name: "Crew", sections: [{ id: "a", title: "", parts: [{ id: "might", name: "Ships", type: "number" }] }] },
  ],
});
const add = (c: Campaign, kind: "hero" | "person", name: string) => addEntity(c, kind, name);
const file = (c: unknown) => JSON.parse(JSON.stringify(c)) as unknown;
const reopened = (c: unknown) => { const r = parseCampaign(file(c)); if (!r.ok) throw new Error(r.reason); return r.campaign; };
const might = (c: Campaign, id: string) => sheetOf(c, id)?.values["might"];

describe("the file", () => {
  it("of version 1 opens as it was, as version 2", () => {
    const c = newCampaign("Old");
    expect(parseCampaign(file({ ...c, version: 1 }))).toEqual({ ok: true, campaign: { ...c, version: 2 } });
    expect(parseCampaign(file({ ...c, version: 3 }))).toEqual({ ok: false, reason: "newer" });
  });
  it("keeps rules and sheets", () => {
    const { campaign, id } = add(chooseRules(newCampaign("x"), game("fish")), "hero", "Ada");
    const c = editValues(campaign, id, (v) => setValue(v, "might", 9));
    expect(reopened(c)).toEqual(c);
  });
  it("lets go of what it can't understand, a piece at a time", () => {
    const { campaign, id } = add(chooseRules(newCampaign("x"), game("fish")), "hero", "Ada");
    const bad = file(campaign) as Campaign & { entities: Record<string, { sheets: Record<string, { values: Record<string, Record<string, unknown>> }> }> };
    Object.assign(bad.entities[id]!.sheets["fish"]!.values["hero"]!, { might: { a: 1 }, luck: 2 });
    (bad.rules as Record<string, unknown>)["worse"] = { format: "gme-rules" };
    const c = reopened(bad);
    expect(sheetOf(c, id)!.values).toMatchObject({ luck: 2 });
    expect(might(c, id)).toBeUndefined();
    expect(Object.keys(c.rules!)).toEqual(["fish"]);
  });
  it("that says it has rules it doesn't have has none", () => expect(reopened({ ...newCampaign("x"), rulesId: "fish" }).rulesId).toBeNull());
  it("never has two rows with one id", () => {
    const { campaign, id } = add(chooseRules(newCampaign("x"), game("fish")), "hero", "Ada");
    const c = reopened(editValues(campaign, id, (v) => ({ ...v, gear: [{ id: "r", values: {} }, { id: "r", values: {} }] }) as Values));
    const rows = rowsOf(sheetOf(c, id)!.values, "gear");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.id).not.toBe(rows[1]!.id);
  });
});

describe("choosing rules", () => {
  it("gives every hero a sheet, and no one else", () => {
    const one = add(newCampaign("x"), "hero", "Ada"), two = add(one.campaign, "person", "Olav");
    expect(sheetOf(two.campaign, one.id)).toBeNull();
    const c = chooseRules(two.campaign, game("fish"));
    expect([rulesOf(c)?.name, might(c, one.id), sheetOf(c, two.id)]).toEqual(["Game fish", 3, null]);
  });
  it("loses nothing on the way to another and back, not even changes to the rules", () => {
    const first = add(chooseRules(newCampaign("x"), game("fish")), "hero", "Ada");
    let c = editValues(first.campaign, first.id, (v) => setValue(v, "might", 9));
    c = editRules(c, (r) => ({ ...r, name: "My fish" }));
    c = chooseRules(c, game("fowl"));
    expect(might(c, first.id)).toBe(3);
    c = chooseRules(c, null);
    expect([rulesOf(c), sheetOf(c, first.id), c.rulesId]).toEqual([null, null, null]);
    c = chooseRules(c, game("fish"));
    expect([rulesOf(c)!.name, might(c, first.id)]).toEqual(["My fish", 9]);
  });
});

describe("a sheet", () => {
  it("is given to anyone, taken away, and is as it was when it's given back", () => {
    const { campaign, id } = add(chooseRules(newCampaign("x"), game("fish")), "person", "Olav");
    let c = editValues(giveSheet(campaign, id, "hero"), id, (v) => setValue(v, "might", 7));
    c = giveSheet(c, id, null);
    expect(sheetOf(c, id)).toBeNull();
    c = giveSheet(c, id, "crew");
    expect([sheetOf(c, id)!.sheet.name, might(c, id)]).toEqual(["Crew", undefined]);
    expect(might(giveSheet(c, id, "hero"), id)).toBe(7);
  });
  it("stays away from a hero who had theirs taken, though rules are changed back and forth", () => {
    const { campaign, id } = add(chooseRules(newCampaign("x"), game("fish")), "hero", "Ada");
    expect(sheetOf(chooseRules(chooseRules(giveSheet(campaign, id, null), null), game("fish")), id)).toBeNull();
  });
  it("of a kind that's gone is no sheet, and nothing changes what isn't there", () => {
    const { campaign, id } = add(chooseRules(newCampaign("x"), game("fish")), "hero", "Ada");
    const c = editRules(campaign, (r) => ({ ...r, sheets: r.sheets.slice(1) }));
    expect(sheetOf(c, id)).toBeNull();
    expect(editValues(c, id, () => ({}))).toBe(c);
    expect(giveSheet(c, id, "nope")).toBe(c);
    expect(editRules(newCampaign("x"), (r) => r).rules).toBeUndefined();
  });
});

describe("what others see", () => {
  const ready = () => {
    const ada = add(chooseRules(newCampaign("x"), game("fish")), "hero", "Ada"), olav = add(ada.campaign, "person", "Olav");
    let c = editEntity(olav.campaign, ada.id, { note: "Doesn't know who Olav is", asks: ["Why?"] });
    c = editValues(giveSheet(c, olav.id, "hero"), olav.id, (v) => setValue(v, "might", 666));
    const scene = Object.values(c.scenes)[0]!;
    return { c: { ...c, scenes: { [scene.id]: { ...scene, body: { type: "doc" as const, content: [{ type: "paragraph", content: [{ type: "mention", attrs: { id: olav.id, label: "Olav" } }] }] } } } }, ada: ada.id, olav: olav.id };
  };
  it("is heroes with their sheets, and only the names of the rest", () => {
    const { c, ada, olav } = ready(), seen = playerView(chooseRules(chooseRules(c, game("fowl")), game("fish")));
    expect(might(seen, ada)).toBe(3);
    expect(seen.entities[ada]).toMatchObject({ note: "", kind: "hero" });
    expect(seen.entities[olav]).toMatchObject({ name: "Olav" });
    expect(JSON.stringify(seen)).not.toMatch(/666|Doesn't know|Why|fowl/);
  });
  it("is the same as text", () => {
    const { c } = ready();
    expect(toMarkdown(c, "players")).toMatch(/## Heroes\n\n### Ada\n\n#### First\n\n- Might: 3\n- Gear: Rope\n/);
    expect(toMarkdown(c, "players")).not.toContain("666");
    expect(toMarkdown(c, "me")).toContain("- Might: 666");
  });
});

describe("changing what can be chosen", () => {
  const rules = (): Rules => { const r = game("fish"); r.sheets[0]!.sections[0]!.parts.push({ id: "state", name: "State", type: "choice", options: ["Well", "Hurt", "Lost"] }, { id: "marks", name: "Marks", type: "choice", many: true, options: ["A", "B", "C"] }, { id: "kit", name: "Kit", type: "list", parts: [{ id: "kind", name: "Kind", type: "choice", options: ["X", "Y"] }] }); return r; };
  const made = () => {
    const one = add(chooseRules(newCampaign("x"), rules()), "hero", "Ada"), two = add(one.campaign, "hero", "Bo");
    const c = [one.id, two.id].reduce((c, id, i) => editValues(c, id, (v) => ({ ...v, state: 2 - i, marks: [0, 2], kit: [{ id: "k", values: { kind: 1 } }] })), two.campaign);
    return { c, of: (c: Campaign) => [one.id, two.id].map((id) => { const v = sheetOf(c, id)!.values; return [v["state"], v["marks"], rowsOf(v, "kit")[0]!.values["kind"]]; }) };
  };
  it("keeps everyone at what they had, wherever it stands now", () => {
    const { c, of } = made();
    // "Hurt" is taken away, "New" comes first.
    let after = editOptions(c, "hero", "state", ["New", "Well", "Gone"], [-1, 0, 2]);
    expect(sheetOf(after, Object.keys(c.entities)[0]!)!.sheet.sections[0]!.parts[2]).toMatchObject({ options: ["New", "Well", "Gone"] });
    after = editOptions(after, "hero", "marks", ["C", "B"], [2, 1]);
    after = editOptions(after, "hero", "kit.kind", ["Y", "X"], [1, 0]);
    expect(of(after)).toEqual([[2, [0], 0], [undefined, [0], 0]]);
  });
  it("leaves it all alone when there is no such part", () => { const { c } = made(); expect(editOptions(c, "hero", "might", ["x"], [0])).toBe(c); });
});

describe("whatever the page takes, a reload gives back", () => {
  const back = (c: Campaign): Campaign => { const read = parseCampaign(JSON.parse(JSON.stringify(c))); if (!read.ok) throw new Error(read.reason); return read.campaign; };
  const long = "Spell after spell. ".repeat(2000);
  it("text of any length, also in a list", async () => {
    const made = addEntity(chooseRules(newCampaign("x"), await loadSet("fifth")), "hero", "Ada"), { id } = made, c = editValues(made.campaign, id, (v) => ({ ...v, spells: long, gear: [{ id: "r", values: { what: long } }, { id: "s", values: { what: "Rope" } }] }));
    expect(back(c)).toEqual(c);
  });
  it("one row or value that can't be doesn't cost the others", async () => {
    const made = addEntity(chooseRules(newCampaign("x"), await loadSet("fifth")), "hero", "Ada"), { id } = made, c = editValues(made.campaign, id, () => ({ a: 5, b: { no: 1 }, c: null, rows: [{ id: "r", values: { what: "Rope", odd: {}, deep: [{ id: "x", values: {} }] } }, 7, { id: 3 }], picks: [1, "x", 2] }) as never);
    expect(sheetOf(back(c), id)!.values).toEqual({ a: 5, rows: [{ id: "r", values: { what: "Rope" } }], picks: [1, 2] });
  });
});
it("knows every id someone has something under, so a new part isn't given an old one's values", async () => {
  const made = addEntity(chooseRules(newCampaign("x"), await loadSet("empty")), "hero", "Ada"), { id } = made, c = editValues(made.campaign, id, (v) => ({ ...v, number: 14, gear: [{ id: "r", values: { weight: 2 } }] }));
  const sheet = sheetOf(c, id)!.sheet.id;
  expect(usedIds(c, sheet)).toEqual(expect.arrayContaining(["number", "gear", "gear.weight"]));
  expect(usedSheets(c)).toContain(sheet);
  expect(usedIds(c, "other")).toEqual([]);
});
