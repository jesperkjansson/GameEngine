import { blank } from "@gme/rules/blank";
import { rowsOf, type Cell, type Part, type Rules, type Sheet, type Value, type Values } from "@gme/rules/format";
import { own, type Campaign, type Entity, type Id, type Sheets } from "./campaign";

/**
 * A campaign's rules, and the sheets of those in it. The campaign carries its
 * own copy of each rule set it has used, and nobody's values are thrown away
 * when another is chosen.
 */

export const rulesOf = (c: Campaign): Rules | null => own(c.rules ?? {}, c.rulesId) ?? null;

export type SheetOf = { rules: Rules; sheet: Sheet; values: Values };
export function sheetOf(c: Campaign, id: Id | null | undefined): SheetOf | null {
  const rules = rulesOf(c), has = rules && own(own(c.entities, id)?.sheets ?? {}, rules.id);
  const sheet = has && rules.sheets.find((s) => s.id === has.sheet);
  return sheet ? { rules, sheet, values: own(has.values, sheet.id) ?? {} } : null;
}

const given = (e: Entity, rules: Rules, sheet: Sheet | null): Entity => {
  const before: Sheets[string] = own(e.sheets ?? {}, rules.id) ?? { sheet: null, values: {} };
  const values = sheet && !Object.hasOwn(before.values, sheet.id) ? { ...before.values, [sheet.id]: blank(sheet) } : before.values;
  return { ...e, sheets: { ...e.sheets, [rules.id]: { sheet: sheet?.id ?? null, values } } };
};

/** Players' characters have a sheet from the start, once there are rules. */
export function withSheet(c: Campaign, e: Entity): Entity {
  const rules = rulesOf(c);
  return e.kind === "hero" && rules && !own(e.sheets ?? {}, rules.id) ? given(e, rules, rules.sheets[0]!) : e;
}

/** The campaign's own copy, if it has had these rules before. Null for none. */
export function chooseRules(c: Campaign, rules: Rules | null): Campaign {
  if (!rules) return { ...c, rulesId: null };
  const next = { ...c, rulesId: rules.id, rules: { ...c.rules, [rules.id]: own(c.rules ?? {}, rules.id) ?? rules } };
  return { ...next, entities: Object.fromEntries(Object.entries(c.entities).map(([id, e]) => [id, withSheet(next, e)])) };
}

/** Gives someone one of the rules' sheets, or none. What was filled in is kept for when it's given again. */
export function giveSheet(c: Campaign, id: Id, sheetId: string | null): Campaign {
  const rules = rulesOf(c), entity = own(c.entities, id), sheet = rules?.sheets.find((s) => s.id === sheetId);
  if (!rules || !entity || (sheetId !== null && !sheet)) return c;
  return { ...c, entities: { ...c.entities, [id]: given(entity, rules, sheet ?? null) } };
}

export function editValues(c: Campaign, id: Id, fn: (values: Values) => Values): Campaign {
  const has = sheetOf(c, id), entity = own(c.entities, id);
  if (!has || !entity) return c;
  const mine = entity.sheets![has.rules.id]!;
  return { ...c, entities: { ...c.entities, [id]: { ...entity, sheets: { ...entity.sheets, [has.rules.id]: { ...mine, values: { ...mine.values, [has.sheet.id]: fn(has.values) } } } } } };
}

/** Every sheet someone has something on, also those that are gone from the rules. */
const filledIn = (c: Campaign): { sheet: string; values: Values }[] =>
  c.rulesId === null ? [] : Object.values(c.entities).flatMap((e) => Object.entries(own(e.sheets ?? {}, c.rulesId)?.values ?? {}).map(([sheet, values]) => ({ sheet, values })));
/** What a new kind of sheet, or a new part, may not be called: someone would find an old one's values in it. */
export const usedSheets = (c: Campaign): string[] => [...new Set(filledIn(c).map((f) => f.sheet))];
export const usedIds = (c: Campaign, sheetId: string): string[] =>
  [...new Set(filledIn(c).filter((f) => f.sheet === sheetId).flatMap(({ values }) => Object.keys(values).flatMap((id) => [id, ...rowsOf(values, id).flatMap((row) => Object.keys(row.values).map((column) => `${id}.${column}`))])))];

/** Changes the campaign's own copy of its rules, for every sheet at once. */
export function editRules(c: Campaign, fn: (rules: Rules) => Rules): Campaign {
  const rules = rulesOf(c);
  return rules ? { ...c, rules: { ...c.rules, [rules.id]: { ...fn(rules), id: rules.id } } } : c;
}

/**
 * Changes what can be chosen in a part (a list's column as `list.column`), and
 * keeps everyone at what they had. `from` has each option's place before, or −1
 * for a new one. Who had one that's gone is back at the start.
 */
export function editOptions(c: Campaign, sheetId: string, id: string, options: string[], from: number[]): Campaign {
  const rules = rulesOf(c), [first, column] = id.split(".") as [string, string?];
  let found = false;
  const put = <T extends Cell | Part>(p: T): T => (p.type === "choice" ? ((found = true), { ...p, options }) : p);
  const next = rules && editRules(c, (r) => ({ ...r, sheets: r.sheets.map((s) => (s.id !== sheetId ? s : { ...s, sections: s.sections.map((x) => ({ ...x, parts: x.parts.map((p) => {
    if (p.id !== first) return p;
    return column === undefined ? put(p) : p.type === "list" ? { ...p, parts: p.parts.map((cell) => (cell.id === column ? put(cell) : cell)) } : p;
  }) })) })) }));
  if (!next || !found) return c;
  const moved = (values: Values, key: string): Values => {
    const was = own(values, key), rest = Object.fromEntries(Object.entries(values).filter(([k]) => k !== key));
    const to = typeof was === "number" ? from.indexOf(was) : Array.isArray(was) ? was.flatMap((n) => (typeof n === "number" && from.includes(n) ? [from.indexOf(n)] : [])).sort((a, b) => a - b) : was;
    return to === undefined || to === -1 ? rest : { ...rest, [key]: to as Value };
  };
  const entities = Object.fromEntries(Object.entries(next.entities).map(([who, e]) => {
    const mine = own(e.sheets ?? {}, rules.id), values = mine && own(mine.values, sheetId);
    if (!values) return [who, e];
    const after = column === undefined ? moved(values, first) : Object.hasOwn(values, first) ? { ...values, [first]: rowsOf(values, first).map((row) => ({ ...row, values: moved(row.values, column) })) } : values;
    return [who, { ...e, sheets: { ...e.sheets, [rules.id]: { ...mine!, values: { ...mine!.values, [sheetId]: after } } } }];
  }));
  return { ...next, entities };
}
