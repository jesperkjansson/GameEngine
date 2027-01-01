import { startOf } from "./blank";
import { parse, work, type Got, type Parsed, type Worked } from "./formula";
import { LIMITS, partsOf, type Cell, type List, type Part, type Row, type Sheet, type Value, type Values } from "./format";

/** What is filled in on a sheet, and what follows from it. */

export type Answer = Worked | { ok: false; why: "unreadable" };
export type Shown = {
  /** What a part comes to, within its limits. A list's column: in a row that row's, otherwise all of them. */
  get: (id: string, row?: Row) => Got;
  /** The most it can be, if there is a most and it can be worked out. */
  most: (id: string, row?: Row) => number | null;
  worked: (id: string, row?: Row) => Answer;
};
/** Where a value stands when it's in a list. */
export type Place = { list: string; row: string };

const own = <T>(all: Record<string, T>, id: string): T | undefined => (Object.hasOwn(all, id) ? all[id] : undefined);
const numberIn = (values: Values, id: string) => { const v = own(values, id); return typeof v === "number" ? v : undefined; };
export const textOf = (values: Values, id: string): string => { const v = own(values, id); return typeof v === "string" ? v : ""; };
export const rowsOf = (values: Values, id: string): Row[] => {
  const v = own(values, id);
  return Array.isArray(v) ? v.filter((r): r is Row => typeof r === "object") : [];
};
/** What is ticked, as places among the options; each once, and only those there are. */
export const chosenOf = (values: Values, part: { id: string; options: string[] }): number[] => {
  const v = own(values, part.id);
  return Array.isArray(v) ? [...new Set(v.filter((n): n is number => typeof n === "number" && n >= 0 && n < part.options.length))] : [];
};
const within = (n: number, least: number, most: number) => Math.max(least, Math.min(most, n));

export function setValue(values: Values, id: string, value: Value, place?: Place): Values {
  if (!place) return { ...values, [id]: value };
  return { ...values, [place.list]: rowsOf(values, place.list).map((r) => (r.id === place.row ? { ...r, values: { ...r.values, [id]: value } } : r)) };
}
export function addRow(sheet: Sheet, values: Values, listId: string): { values: Values; id: string } {
  const id = crypto.randomUUID(), rows = rowsOf(values, listId);
  const list = partsOf(sheet).find((p): p is List => p.id === listId && p.type === "list");
  if (!list || rows.length >= LIMITS.rows) return { values, id };
  return { values: { ...values, [listId]: [...rows, { id, values: startOf(list.parts) }] }, id };
}
export const removeRow = (values: Values, listId: string, rowId: string): Values => ({ ...values, [listId]: rowsOf(values, listId).filter((r) => r.id !== rowId) });

/** A sheet is worked out again at each press of a key; its formulas are read once. */
const known = new Map<string, Parsed>();
export function readFormula(formula: string): Parsed {
  let parsed = known.get(formula);
  if (!parsed) {
    if (known.size > 2000) known.clear();
    known.set(formula, (parsed = parse(formula)));
  }
  return parsed;
}

const BUSY = Symbol();
/** How far one may lead to another that leads to another. Far past what anyone makes, and well short of what a browser can follow. */
const FARTHEST = 2000;

export function show(sheet: Sheet, values: Values): Shown {
  const cells = new Map<string, Cell>(), lists = new Map<string, List>();
  for (const part of partsOf(sheet)) {
    if (part.type === "list") {
      lists.set(part.id, part);
      for (const cell of part.parts) cells.set(`${part.id}.${cell.id}`, cell);
    } else if (part.type !== "roll") cells.set(part.id, part);
  }
  const answers = new Map<string, Answer | typeof BUSY>();
  const rows = new Map<string, { all: Row[]; ids: Set<string> }>(), columns = new Map<string, Got>();
  const rowsIn = (list: string) => {
    let found = rows.get(list);
    if (!found) {
      const all = rowsOf(values, list);
      rows.set(list, (found = { all, ids: new Set(all.map((r) => r.id)) }));
    }
    return found;
  };
  let far = 0;

  /** Each is worked out once. One met again while it's being worked out leads back to itself. */
  function answer(key: string, formula: string, row?: Row): Answer {
    const found = answers.get(key);
    if (found === BUSY) return { ok: false, why: "nothing" };
    if (found) return found;
    answers.set(key, BUSY);
    const read = readFormula(formula), steps = read.ok ? read.steps + 5 : 0;
    far += steps;
    const a: Answer = !read.ok ? { ok: false, why: "unreadable" } : far > FARTHEST ? { ok: false, why: "too-long" } : work(read.tree, (id) => get(id, row));
    far -= steps;
    answers.set(key, a);
    return a;
  }
  /** In a row, `{list.column}` is that row's, if it's that list's row. */
  const inRow = (id: string, row?: Row): Values | null => {
    const dot = id.indexOf(".");
    if (dot < 0) return values;
    return row && rowsIn(id.slice(0, dot)).ids.has(row.id) ? row.values : null;
  };
  const key = (what: string, id: string, row?: Row) => `${what} ${id} ${id.includes(".") ? row?.id : ""}`;

  function most(id: string, row?: Row): number | null {
    const cell = cells.get(id);
    if (!cell) return null;
    if (cell.type === "clock") return cell.most;
    if ((cell.type !== "track" && cell.type !== "number") || cell.most === undefined) return null;
    const a = answer(key("most", id, row), cell.most, row);
    return a.ok ? Math.floor(a.value) : null;
  }
  function worked(id: string, row?: Row): Answer {
    const cell = cells.get(id);
    return cell?.type === "worked" ? answer(key("is", id, row), cell.formula, row) : { ok: false, why: "nothing" };
  }
  function get(id: string, row?: Row): Got {
    const list = lists.get(id);
    if (list) return rowsIn(id).all.map(() => 1);
    const cell = cells.get(id);
    if (!cell) return null;
    const where = inRow(id, row);
    if (!where) {
      const found = columns.get(id);
      if (found !== undefined) return found;
      const all = rowsIn(id.slice(0, id.indexOf("."))).all.map((r) => get(id, r));
      const got = all.includes(null) && cell.type !== "text" ? null : all.flatMap((n) => n ?? []);
      columns.set(id, got);
      return got;
    }
    switch (cell.type) {
      case "text": return textOf(where, cell.id) ? NaN : null; // there, but not a number
      case "choice": return cell.many ? chosenOf(where, cell) : within(Math.trunc(numberIn(where, cell.id) ?? 0), 0, cell.options.length - 1);
      case "clock": return within(numberIn(where, cell.id) ?? 0, 0, cell.most);
      case "worked": { const a = worked(id, row); return a.ok ? a.value : null; }
      case "number": {
        const least = cell.least ?? -LIMITS.number;
        return within(numberIn(where, cell.id) ?? cell.start ?? within(0, least, Infinity), least, Math.max(least, most(id, row) ?? LIMITS.number));
      }
      case "track": {
        const top = most(id, row), least = cell.least ?? 0;
        return top === null ? null : within(numberIn(where, cell.id) ?? cell.start ?? within(0, least, Infinity), least, Math.max(least, top));
      }
    }
  }
  return { get, most, worked };
}

/** A part by its id, a list's column as `list.column`. */
export function findPart(sheet: Sheet, id: string): Part | undefined {
  const [first, column] = id.split(".");
  const part = partsOf(sheet).find((p) => p.id === first);
  return column === undefined ? part : part?.type === "list" ? part.parts.find((c) => c.id === column) : undefined;
}
