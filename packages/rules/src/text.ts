import { wordFor } from "./dice";
import { rowsOf, type Cell, type Row, type Sheet, type Values } from "./format";
import { chosenOf, show, textOf, type Shown } from "./sheet";

/** What can't be worked out. */
export const NOTHING = "–";
export const withSign = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

/** Ticks as full boxes, and what is in the next. */
export const inBoxes = (ticks: number, most: number, each: number) => ({ full: Math.floor(ticks / each), more: ticks % each, boxes: Math.ceil(most / each) });

/** What a part has, as it's said: "+2", "Good (3)", "5 of 7". Nothing written is "". */
export function say(cell: Cell, id: string, shown: Shown, values: Values, row?: Row): string {
  const where = row ? row.values : values;
  if (cell.type === "text") return textOf(where, cell.id).trim();
  if (cell.type === "choice" && cell.many) return chosenOf(where, cell).map((n) => cell.options[n]).join(", ");
  const got = shown.get(id, row);
  if (typeof got !== "number") return NOTHING;
  if (cell.type === "choice") return cell.options[got]!;
  if (cell.type === "track" && cell.each) {
    const { full, more, boxes } = inBoxes(got, shown.most(id, row) ?? got, cell.each);
    return `${full} of ${boxes}${more ? `, and ${more} of ${cell.each} in the next` : ""}`;
  }
  if (cell.type === "clock" || (cell.type === "track" && cell.look !== "line")) return `${got} of ${shown.most(id, row)}`;
  const n = cell.type === "track" || cell.signed ? withSign(got) : String(got);
  const word = cell.type === "track" ? null : wordFor(cell.words, got);
  return word ? `${word} (${n})` : n;
}

/** A sheet to read or print. Parts where nothing is written are left out. */
export function sheetLines(sheet: Sheet, values: Values): { title: string; lines: string[] }[] {
  const shown = show(sheet, values);
  return sheet.sections.flatMap(({ title, parts }) => {
    const lines = parts.flatMap((part) => {
      if (part.type === "roll") return [];
      const said = part.type === "list"
        ? rowsOf(values, part.id).map((row) => part.parts.map((cell) => say(cell, `${part.id}.${cell.id}`, shown, values, row)).filter(Boolean).join(", "))
        : [say(part, part.id, shown, values)];
      return said.filter(Boolean).map((s) => (part.name ? `${part.name}: ${s}` : s));
    });
    return lines.length ? [{ title, lines }] : [];
  });
}
