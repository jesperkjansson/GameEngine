import { checkRules, type Fault } from "./check";
import { parse, uses, write, type Names, type Problem } from "./formula";
import { LIMITS, partsOf, type Cell, type List, type Part, type RollPart, type Rules, type Section, type Sheet } from "./format";
import { findPart, readFormula } from "./sheet";

/**
 * Changing a rule set, one thing at a time. A part is found by its id, a
 * list's column as `list.column`. What can't be done changes nothing, and
 * whatever is done leaves a rule set that can be saved and opened.
 */

type CellType = Cell["type"];
type Added = { rules: Rules; id: string };
/** Some of a part's own things. Undefined takes one away. */
export type Patch = Record<string, unknown>;

/** A name as an id that isn't taken: "Styrka & Ära" is `styrka-ara`. People never see it; those who read the file do. */
export function newId(name: string, taken: Iterable<string>): string {
  const all = new Set(taken), free = (id: string) => !all.has(id) && !(id in {});
  const plain = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const id = (!plain ? "part" : /^[a-z]/.test(plain) ? plain : `part-${plain}`).slice(0, 40).replace(/-$/, "");
  for (let n = 1; ; n++) {
    const end = n === 1 ? "" : `-${n}`, next = id.slice(0, 40 - end.length) + end;
    if (free(next)) return next;
  }
}
/** What no part, question or pool of dice on a sheet may be called again. */
export const taken = (sheet: Sheet): string[] => ["it", "total", ...partsOf(sheet).flatMap((p) => [p.id, ...(p.type === "roll" ? [...(p.roll.ask ?? []), ...p.roll.dice].map((x) => x.id) : [])])];

/** Without spaces nobody sees. */
export const tidyName = (name: string): string => name.trim().replace(/\s+/g, " ");
const named = (name: string) => name.slice(0, LIMITS.name);
const inSheet = (rules: Rules, sheetId: string, fn: (s: Sheet) => Sheet): Rules => ({ ...rules, sheets: rules.sheets.map((s) => (s.id === sheetId ? fn(s) : s)) });
const inParts = (sheet: Sheet, fn: (parts: Part[], section: Section) => Part[]): Sheet => ({ ...sheet, sections: sheet.sections.map((s) => ({ ...s, parts: fn(s.parts, s) })) });
/** One part, or one column, changed in its place. */
const inPart = (sheet: Sheet, id: string, fn: <T extends Part>(part: T) => T): Sheet => {
  const [first, column] = id.split(".");
  return inParts(sheet, (parts) => parts.map((p) => (p.id !== first ? p : column === undefined ? fn(p) : p.type === "list" ? { ...p, parts: p.parts.map((c) => (c.id === column ? fn(c) : c)) } : p)));
};
function swapped<T>(all: T[], from: number, by: number): T[] {
  const to = from + by;
  if (from < 0 || to < 0 || to >= all.length) return all;
  const next = [...all];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

// Sheets and sections

/** `used`: ids that someone has something under, though what had them is gone. */
export function addSheet(rules: Rules, name: string, used: string[] = []): Added {
  if (rules.sheets.length >= LIMITS.sheets) return { rules, id: rules.sheets.at(-1)!.id };
  const id = newId(name, [...used, ...rules.sheets.map((s) => s.id)]);
  return { rules: { ...rules, sheets: [...rules.sheets, { id, name: named(name), sections: [{ id: "first", title: "", parts: [] }] }] }, id };
}
export const editSheet = (rules: Rules, sheetId: string, name: string): Rules => inSheet(rules, sheetId, (s) => ({ ...s, name: named(name) }));
/** There is always one left. */
export const removeSheet = (rules: Rules, sheetId: string): Rules => (rules.sheets.length > 1 ? { ...rules, sheets: rules.sheets.filter((s) => s.id !== sheetId) } : rules);

export function addSection(rules: Rules, sheetId: string, title: string): Added {
  const sheet = rules.sheets.find((s) => s.id === sheetId);
  if (!sheet || sheet.sections.length >= LIMITS.sections) return { rules, id: sheet?.sections.at(-1)?.id ?? "" };
  const id = newId(title, sheet.sections.map((s) => s.id));
  return { rules: inSheet(rules, sheetId, (s) => ({ ...s, sections: [...s.sections, { id, title: named(title), parts: [] }] })), id };
}
export const editSection = (rules: Rules, sheetId: string, id: string, title: string): Rules =>
  inSheet(rules, sheetId, (s) => ({ ...s, sections: s.sections.map((x) => (x.id === id ? { ...x, title: named(title) } : x)) }));
export const moveSection = (rules: Rules, sheetId: string, id: string, by: -1 | 1): Rules =>
  inSheet(rules, sheetId, (s) => ({ ...s, sections: swapped(s.sections, s.sections.findIndex((x) => x.id === id), by) }));
export const removeSection = (rules: Rules, sheetId: string, id: string): Rules =>
  inSheet(rules, sheetId, (s) => tidy({ ...s, sections: s.sections.filter((x) => x.id !== id) }));

// Parts

/** Something that works as it is, to change from there. */
function fresh(type: Part["type"], id: string, name: string, used: string[]): Part {
  const base = { id, name: named(name) };
  switch (type) {
    case "number": return { ...base, type, start: 0 };
    case "text": return { ...base, type };
    case "choice": return { ...base, type, options: ["A", "B"] };
    case "track": return { ...base, type, most: "5" };
    case "clock": return { ...base, type, most: 4 };
    case "worked": return { ...base, type, formula: "0" };
    case "list": return { ...base, type, parts: [{ id: "what", name: "What", type: "text" }] };
    case "roll": {
      const dice = newId("dice", [...used, id]);
      return { ...base, type, roll: { dice: [{ id: dice, name: "Dice", count: "1", sides: 6 }], total: `sum({${dice}})` } };
    }
  }
}
export function addPart(rules: Rules, sheetId: string, sectionId: string, type: Part["type"], name: string, gone: string[] = []): Added {
  const sheet = rules.sheets.find((s) => s.id === sheetId);
  if (!sheet?.sections.some((s) => s.id === sectionId) || partsOf(sheet).length >= LIMITS.parts) return { rules, id: "" };
  const used = [...taken(sheet), ...gone], id = newId(name, used), part = fresh(type, id, name, used);
  return { rules: inSheet(rules, sheetId, (s) => inParts(s, (parts, section) => (section.id === sectionId ? [...parts, part] : parts))), id };
}
export function addColumn(rules: Rules, sheetId: string, listId: string, type: CellType, name: string, gone: string[] = []): Added {
  const sheet = rules.sheets.find((s) => s.id === sheetId), list = sheet && findPart(sheet, listId);
  if (list?.type !== "list" || list.parts.length >= LIMITS.columns) return { rules, id: "" };
  const id = newId(name, [...list.parts.map((c) => c.id), ...gone.flatMap((g) => (g.startsWith(`${listId}.`) ? [g.slice(listId.length + 1)] : []))]), cell = fresh(type, id, name, []) as Cell;
  return { rules: inSheet(rules, sheetId, (s) => inPart(s, listId, (p) => ({ ...p, parts: [...(p as List).parts, cell] }))), id: `${listId}.${id}` };
}

/** With something changed in it. What is set to nothing is taken away. */
export const patched = <T extends object>(all: T, patch: { [K in keyof T]?: T[K] | undefined }): T => Object.fromEntries(Object.entries({ ...all, ...patch }).filter(([, v]) => v !== undefined)) as T;
/** The page offers each kind only what it has, and looks at the whole before it's kept. */
export const editPart = (rules: Rules, sheetId: string, id: string, patch: Patch): Rules =>
  inSheet(rules, sheetId, (s) => inPart(s, id, (p) => patched(p, patch as Partial<typeof p>)));
export const rename = (rules: Rules, sheetId: string, id: string, name: string): Rules => editPart(rules, sheetId, id, { name: named(name) });

/** Another kind of part in the same place. What both kinds have is kept. */
export function turnInto(rules: Rules, sheetId: string, id: string, type: CellType): Rules {
  return inSheet(rules, sheetId, (sheet) => inPart(sheet, id, (part) => {
    if (part.type === "list" || part.type === "roll" || part.type === type) return part;
    const { name, hint, joined, wide } = part, was = part as Partial<Record<string, unknown>>;
    const made = fresh(type, part.id, name, []) as Record<string, unknown>;
    const numeric = part.type === "number" || part.type === "track";
    if (numeric && (type === "number" || type === "track")) for (const key of ["least", "most", "start"]) {
      const v = was[key];
      if (v !== undefined) made[key] = typeof v === "number" && type === "track" ? Math.trunc(v) : v;
    }
    if (part.type === "clock" && type === "track") made["most"] = String(part.most);
    if (numeric && type === "clock") {
      const most = Number(part.most);
      if (Number.isInteger(most) && most >= 1 && most <= LIMITS.clock) made["most"] = most;
    }
    if ((part.type === "number" && type === "worked") || (part.type === "worked" && type === "number")) for (const key of ["signed", "words"]) made[key] = was[key];
    return patched(made, { hint, joined, wide }) as typeof part;
  }));
}

/** Past the first or last in its section it goes into the next one. */
export function movePart(rules: Rules, sheetId: string, id: string, by: -1 | 1): Rules {
  const [first, column] = id.split(".");
  return inSheet(rules, sheetId, (sheet) => {
    if (column !== undefined) return inPart(sheet, first!, (p) => (p.type === "list" ? { ...p, parts: swapped(p.parts, p.parts.findIndex((c) => c.id === column), by) } : p));
    const at = sheet.sections.findIndex((s) => s.parts.some((p) => p.id === first));
    if (at < 0) return sheet;
    const { parts } = sheet.sections[at]!, i = parts.findIndex((p) => p.id === first), part = parts[i]!;
    if (i + by >= 0 && i + by < parts.length) return inParts(sheet, (all, s) => (s.id === sheet.sections[at]!.id ? swapped(all, i, by) : all));
    const to = sheet.sections[at + by];
    if (!to) return sheet;
    return inParts(sheet, (all, s) => (s.id === to.id ? (by < 0 ? [...all, part] : [part, ...all]) : all.filter((p) => p !== part)));
  });
}
/** A list keeps its last column: remove the list itself. */
export function removePart(rules: Rules, sheetId: string, id: string): Rules {
  const [first, column] = id.split(".");
  return inSheet(rules, sheetId, (sheet) => tidy(column === undefined
    ? inParts(sheet, (parts) => parts.filter((p) => p.id !== first))
    : inPart(sheet, first!, (p) => (p.type === "list" && p.parts.length > 1 ? { ...p, parts: p.parts.filter((c) => c.id !== column) } : p))));
}
/** Nothing is rolled with something that isn't there. */
const tidy = (sheet: Sheet): Sheet => inParts(sheet, (parts) => parts.map((p) => {
  if (p.type !== "roll" || !p.roll.with || p.roll.with.every((id) => findPart(sheet, id))) return p;
  const { with: all, ...roll } = p.roll, left = all.filter((id) => findPart(sheet, id));
  return { ...p, roll: left.length ? { ...roll, with: left } : roll };
}));

// Formulas

/** Every formula in a part, and what a roll is made with. */
function asks(part: Part): string[] {
  const all = (...formulas: (string | number | undefined)[]) => formulas.flatMap((f) => { const read = typeof f === "string" ? readFormula(f) : null; return read?.ok ? uses(read.tree) : []; });
  switch (part.type) {
    case "worked": return all(part.formula);
    case "number": case "track": return all(part.most);
    case "roll": { const { roll: r } = part; return [...(r.with ?? []), ...all(...r.dice.flatMap((d) => [d.count, d.sides, d.keep]), r.total, ...[...(r.results ?? []), ...(r.notes ?? [])].map((x) => x.when))]; }
    default: return [];
  }
}
/** The names of those that are worked out or rolled with any of these, and aren't among them. */
export function usedBy(sheet: Sheet, ids: string[]): string[] {
  const among = (id: string) => ids.includes(id) || ids.includes(id.split(".")[0]!);
  const uses = (part: Part) => asks(part).some(among);
  return partsOf(sheet).flatMap((p) => {
    if (among(p.id)) return [];
    if (p.type !== "list") return uses(p) ? [p.name] : [];
    return p.parts.filter((c) => !among(`${p.id}.${c.id}`) && uses(c)).map((c) => `${p.name}: ${c.name}`);
  });
}

/** What a formula in this part can use, by the names people see. Two with one name are told apart by a number. `itself`: also the part, to read what someone wrote and say why it can't be. */
export function namesFor(sheet: Sheet, id: string, itself = false): Names {
  const [first, column] = id.split("."), self = findPart(sheet, id), list = column === undefined ? null : first;
  const names = partsOf(sheet).flatMap((p): Names => {
    if (p.type === "roll" || p.type === "text") return [];
    if (p.type !== "list") return [{ id: p.id, name: p.name }];
    const columns = p.parts.filter((c) => c.type !== "text").map((c) => ({ id: `${p.id}.${c.id}`, name: p.id === list ? c.name : `${p.name}: ${c.name}` }));
    return [...columns, { id: p.id, name: p.name }];
  });
  if (self?.type === "roll") names.unshift(...ofRoll(self));
  const seen = new Map<string, number>();
  return names.map(({ id, name }) => ({ id, name: tidyName(name) })).map((n) => {
    const key = n.name.toLowerCase(), nth = (seen.get(key) ?? 0) + 1;
    seen.set(key, nth);
    return nth === 1 ? n : { ...n, name: `${n.name} (${nth})` };
  }).filter((n) => itself || n.id !== id);
}
const ofRoll = ({ roll }: RollPart): Names => [
  ...(roll.with?.length ? [{ id: "it", name: "It" }] : []),
  ...(roll.ask ?? []).map((a) => ({ id: a.id, name: a.name })),
  ...roll.dice.map((d, i) => ({ id: d.id, name: d.name || (roll.dice.length > 1 ? `Dice ${i + 1}` : "Dice") })),
  { id: "total", name: "Total" },
];

/** From what a person writes to what the file holds. */
export function formulaFrom(text: string, names: Names): { ok: true; formula: string } | { ok: false; problem: Problem } {
  const read = parse(text, names);
  return read.ok ? { ok: true, formula: write(read.tree) } : { ok: false, problem: read.problem };
}
/** And back. One that can't be read is shown as it is. */
export function formulaTo(formula: string, names: Names): string {
  const read = readFormula(formula);
  return read.ok ? write(read.tree, names) : formula;
}
/** With ids for names, so that a fault is the same fault whatever things are called. */
const unnamed = (rules: Rules): Rules => ({
  ...rules,
  sheets: rules.sheets.map((s) => ({ ...inParts(s, (parts) => parts.map((p) => (p.type === "list" ? { ...p, name: p.id, parts: p.parts.map((c) => ({ ...c, name: `${p.id}.${c.id}` })) } : { ...p, name: p.id }))), name: s.id })),
});
/** What was looked through after one change is what the next is compared with. */
const seen = new WeakMap<Rules, string[]>();
function faultsOf(rules: Rules): string[] {
  const faults = seen.get(rules) ?? checkRules(unnamed(rules)).map((f) => JSON.stringify(f));
  seen.set(rules, faults);
  return faults;
}
/** What a change would break that wasn't broken before. */
export function newFault(before: Rules, after: Rules): Fault | null {
  const had = new Set(faultsOf(before)), at = faultsOf(after).findIndex((f) => !had.has(f));
  return at < 0 ? null : checkRules(after)[at]!; // the same, in the same order, with the names people see
}
