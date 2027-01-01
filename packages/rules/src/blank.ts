import { partsOf, type Cell, type Sheet, type Value, type Values } from "./format";

/** What a new sheet has. By itself, so that a campaign can be made without everything that works sheets out. */

const start = (cell: Cell): Value | undefined => ("start" in cell ? cell.start : undefined);
export const startOf = (cells: Cell[]): Values => Object.fromEntries(cells.flatMap((c) => { const v = start(c); return v === undefined ? [] : [[c.id, v]]; }));

export function blank(sheet: Sheet): Values {
  const out: Values = {};
  for (const part of partsOf(sheet)) {
    if (part.type === "roll") continue;
    if (part.type !== "list") Object.assign(out, startOf([part]));
    else if (part.start?.length) out[part.id] = part.start.map((values) => ({ id: crypto.randomUUID(), values: { ...startOf(part.parts), ...values } }));
  }
  return out;
}
