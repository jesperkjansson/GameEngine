import { describe, expect, it } from "vitest";
import { SLOTS } from "./method";
import { KINDS_OF_STORY, METHODS, examplesOf, loadTable, parseTable, roll, rollAll, type Table } from "./index";
import { CREDITS } from "./credits";

const tables = await Promise.all(KINDS_OF_STORY.filter((k) => k.id !== "other").map(async (k) => [k.id, (await loadTable(k.id))!] as const));
/** Answers to these are titles of scenes, or names. */
const TITLES = ["trouble", "obstacle", "setback", "find", "step", "finale", "turn", "price", "choice", "after", "clue"];
/** Creatures and names from D&D's own free rules, which the Lazy GM's document also holds. */
const THEIRS = /\b(satyrs?|wererats?|goblins?|kobolds?|orcs?|tieflings?|dragonborn|half-?lings?|beholders?|liches|lich|archdevils?|demon princes?|unseelie|planar|owlbears?|mind flayers?|gnolls?|drow|hags?|ghouls?|dungeons? (?:&|and) dragons?)\b/i;
const DARK = /\b(slav\w*|tortur\w*|suicid\w*|rap(?:e|ed|ist)|molest\w*|genocid\w*|cannibal\w*|abuse[ds]?|hang(?:ed|ing) (?:him|her|them)sel\w*|dead child\w*|murdered child\w*)\b/i;

describe.each(tables)("ideas for %s", (_, table: Table) => {
  it.each(SLOTS)("%s: many, short and whole", (slot) => {
    const seen = new Set<string>();
    let last: string[] = [];
    for (let i = 0; i < 500; i++) {
      const { text } = roll(slot, table, [], last);
      expect(last).not.toContain(text);
      expect(text).toBe(text.trim());
      expect(text).not.toMatch(/[{}]|\s\s|,,|\.\.|\ba (?=[aeio])|\ban (?![aeiouh])/i);
      expect(text.length).toBeLessThanOrEqual(TITLES.includes(slot) ? 60 : 110);
      expect(text[0]).toBe(text[0]!.toUpperCase());
      expect(text).not.toMatch(THEIRS);
      expect(text).not.toMatch(DARK);
      seen.add(text);
      last = [text];
    }
    expect(seen.size).toBeGreaterThanOrEqual(slot === "person" ? 200 : 20);
  });
  it("says where each list is from, and has no list twice or unused", () => {
    const used = new Set(Object.values(table.ideas).flat().flatMap((p) => [...p.matchAll(/\{(\w+)\}/g)].map((m) => m[1])));
    for (const [name, list] of Object.entries(table.lists)) {
      expect(table.credits[list.credit]?.licence, name).toBeTruthy();
      expect(new Set(list.items).size, name).toBe(list.items.length);
      expect(used, name).toContain(name);
    }
  });
});

describe("a roll", () => {
  const table = tables[0]![1];
  it("says whose idea it was, unless it's the engine's own", () => {
    const from = new Set(Array.from({ length: 300 }, () => roll("person", table, []).from));
    expect([...from].some((f) => f?.includes("Shawn Tomkin"))).toBe(true);
    expect(roll("choice", table, []).from).toBeUndefined();
  });
  it("gives the examples when no kind of story is chosen, and each in turn", () => {
    expect(roll("place", null, ["a", "b"], ["a"])).toEqual({ text: "b" });
    // When all have been given: any but the one that is there now, which comes last.
    for (let i = 0; i < 30; i++) expect(["a", "b"]).toContain(roll("place", null, ["a", "b", "c"], ["a", "b", "c"]).text);
  });
  it("is the same for the same dice", () => expect(roll("person", table, [], [], () => 0)).toEqual(roll("person", table, [], [], () => 0)));
  it("writes a or an as it's said", () => {
    const t = { ...table, lists: { x: { credit: 0, items: ["honest man", "old man", "useful man", "hunter", "one-eyed man", "unusual man"] } }, ideas: { ...table.ideas, goal: ["{a} {x}"] } };
    const seen = new Set(Array.from({ length: 200 }, () => roll("goal", t, []).text));
    expect([...seen].toSorted()).toEqual(["A hunter", "A one-eyed man", "A useful man", "An honest man", "An old man", "An unusual man"]);
  });
  it("gives each field examples of its own kind", () => {
    const acts = METHODS.find((m) => m.id === "acts")!, win = acts.questions.find((q) => q.id === "win")!;
    for (let i = 0; i < 30; i++) {
      const [what, cost] = rollAll(acts, null).answers["win"]!;
      expect(examplesOf(win, 0)).toContain(what);
      expect(examplesOf(win, 1)).toContain(cost);
    }
    expect(examplesOf(win, 0).some((e) => examplesOf(win, 1).includes(e))).toBe(false);
  });
  it("never gives the same answer twice in one story", () => {
    for (const m of METHODS) for (let i = 0; i < 30; i++) {
      const given = Object.values(rollAll(m, table).answers).flat();
      expect(new Set(given).size).toBe(given.length);
    }
  });
});

describe("a table from a stranger", () => {
  const change = (edit: (t: Table) => void) => { const t = structuredClone(tables[0]![1]); edit(t); return parseTable(t).ok; };
  it("is read when it's whole", () => expect(change(() => {})).toBe(true));
  it("is refused without a licence, or with a list from nowhere", () => {
    expect(change((t) => { t.credits[0]!.licence = ""; })).toBe(false);
    expect(change((t) => { Object.values(t.lists)[0]!.credit = 99; })).toBe(false);
    expect(change((t) => { t.ideas.goal = ["{nothing}"]; })).toBe(false);
  });
});

it("credits everyone whose tables are used, as they have asked", () => {
  expect(CREDITS.map((c) => c.author)).toEqual(expect.arrayContaining(["Michael E. Shea", "Shawn Tomkin"]));
  expect(CREDITS.find((c) => c.author === "Michael E. Shea")!.notice).toBe(
    "This work includes material taken from the Lazy GM's Resource Document by Michael E. Shea of SlyFlourish.com, available under a Creative Commons Attribution 4.0 International License.",
  );
  for (const c of CREDITS) expect(c.changes).toBeTruthy();
});
