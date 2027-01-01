import { uses, type Problem, type Tree } from "./formula";
import { partsOf, type Cell, type Rules, type Sheet } from "./format";
import { findPart, readFormula } from "./sheet";

/** What in a rule set doesn't hang together. The page says it in words. */
export type Fault =
  | { type: "twice"; sheet: string; id: string }
  | { type: "formula"; sheet: string; part: string; problem: Problem }
  /** It asks for something that isn't there. */
  | { type: "gone"; sheet: string; part: string; id: string }
  /** It uses many as if they were one: a column, several chosen, or dice. */
  | { type: "many"; sheet: string; part: string; id: string }
  | { type: "text"; sheet: string; part: string; id: string }
  | { type: "circle"; sheet: string; path: string[] };

export function checkRules(rules: Rules): Fault[] {
  const twice = repeated(rules.sheets.map((s) => s.id)).map((id): Fault => ({ type: "twice", sheet: "", id }));
  return [...twice, ...rules.sheets.flatMap(checkSheet)];
}

const repeated = (ids: string[]) => [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
export const nameOf = (sheet: Sheet, id: string): string => {
  const [list, column] = id.split(".");
  const name = findPart(sheet, id)?.name || id;
  return column === undefined ? name : `${findPart(sheet, list!)?.name || list}: ${name}`;
};

/** The formulas a part has by itself, outside of rolls. */
const formulaOf = (cell: Cell): string | undefined => (cell.type === "worked" ? cell.formula : cell.type === "track" || cell.type === "number" ? cell.most : undefined);

type Kind = "one" | "many" | "text";

function checkSheet(sheet: Sheet): Fault[] {
  const faults: Fault[] = [], parts = partsOf(sheet);
  const double = (ids: string[]) => faults.push(...repeated(ids).map((id): Fault => ({ type: "twice", sheet: sheet.name, id })));
  double(sheet.sections.map((s) => s.id));
  double(parts.map((p) => p.id));

  const kind = (id: string, list?: string): Kind | null => {
    const part = findPart(sheet, id);
    if (!part || part.type === "roll") return null;
    if (part.type === "text") return "text";
    if (part.type === "list" || (part.type === "choice" && part.many)) return "many";
    return id.includes(".") && id.split(".")[0] !== list ? "many" : "one";
  };
  const look = (formula: string | undefined, part: string, of: (id: string) => Kind | null): string[] => {
    if (formula === undefined) return [];
    const read = readFormula(formula);
    if (!read.ok) return faults.push({ type: "formula", sheet: sheet.name, part, problem: read.problem }), [];
    for (const { id, as } of asked(read.tree)) {
      const is = of(id);
      if (!is) faults.push({ type: "gone", sheet: sheet.name, part, id });
      else if (is === "text" && as !== "given") faults.push({ type: "text", sheet: sheet.name, part, id });
      else if (is === "many" && as === "one") faults.push({ type: "many", sheet: sheet.name, part, id });
    }
    return uses(read.tree);
  };

  const needs = new Map<string, string[]>();
  for (const part of parts) {
    if (part.type === "list") {
      double(part.parts.map((c) => c.id));
      for (const cell of part.parts) needs.set(`${part.id}.${cell.id}`, look(formulaOf(cell), cell.name, (id) => kind(id, part.id)));
    } else if (part.type === "roll") {
      const { roll } = part, lists = new Set((roll.with ?? []).filter((id) => id.includes(".")).map((id) => id.split(".")[0]!));
      const list = lists.size === 1 && roll.with!.every((id) => id.includes(".")) ? [...lists][0] : undefined;
      const mine = [...(roll.ask ?? []).map((a) => a.id), ...roll.dice.map((d) => d.id)];
      const taken = [...parts.map((p) => p.id), "it", "total"];
      double(mine);
      faults.push(...mine.filter((id) => taken.includes(id)).map((id): Fault => ({ type: "twice", sheet: sheet.name, id })));
      for (const id of roll.with ?? []) {
        const is = kind(id, id.split(".")[0]);
        if (is !== "one") faults.push({ type: is ?? "gone", sheet: sheet.name, part: part.name, id });
      }
      const before = (id: string): Kind | null =>
        roll.ask?.some((a) => a.id === id) ? "one" : id === "it" ? (roll.with?.length ? "one" : null) : kind(id, list);
      const thrown = (id: string): Kind | null => (roll.dice.some((d) => d.id === id) ? "many" : before(id));
      for (const die of roll.dice) for (const f of [die.count, typeof die.sides === "string" && die.sides !== "fate" ? die.sides : undefined, die.keep]) look(f, part.name, before);
      look(roll.total, part.name, thrown);
      for (const r of [...(roll.results ?? []), ...(roll.notes ?? [])]) look(r.when, part.name, (id) => (id === "total" && roll.total !== undefined ? "one" : thrown(id)));
    } else needs.set(part.id, look(formulaOf(part), part.name, (id) => kind(id)));
  }
  const path = circle(needs);
  if (path) faults.push({ type: "circle", sheet: sheet.name, path: path.map((id) => nameOf(sheet, id)) });
  return faults;
}

/** What a formula asks for, and as what. */
function asked(tree: Tree): { id: string; as: "one" | "many" | "given" }[] {
  if (tree[0] === "part") return [{ id: tree[1], as: "one" }];
  if (tree[0] === "number") return [];
  if (tree[0] !== "call") return (tree.slice(1) as Tree[]).flatMap(asked);
  const [, fn, given] = tree;
  if (!["highest", "lowest", "sum", "count", "given"].includes(fn)) return given.flatMap(asked);
  return [{ id: (given[0] as ["part", string])[1], as: fn === "given" ? "given" : "many" }, ...given.slice(1).flatMap(asked)];
}

/** The first way from something back to itself. */
export function circle(needs: Map<string, string[]>): string[] | null {
  const done = new Set<string>(), path: string[] = [];
  const walk = (id: string): string[] | null => {
    if (path.includes(id)) return [...path.slice(path.indexOf(id)), id];
    if (done.has(id)) return null;
    path.push(id);
    for (const next of needs.get(id) ?? []) {
      const found = walk(next);
      if (found) return found;
    }
    path.pop();
    done.add(id);
    return null;
  };
  for (const id of needs.keys()) {
    const found = walk(id);
    if (found) return found;
  }
  return null;
}
