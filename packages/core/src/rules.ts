import { blank, type Rules, type Sheet, type Values } from "@gme/rules";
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

/** Changes the campaign's own copy of its rules, for every sheet at once. */
export function editRules(c: Campaign, fn: (rules: Rules) => Rules): Campaign {
  const rules = rulesOf(c);
  return rules ? { ...c, rules: { ...c.rules, [rules.id]: { ...fn(rules), id: rules.id } } } : c;
}
