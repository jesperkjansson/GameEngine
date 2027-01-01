"use client";
import { NOTHING, chosenOf, inBoxes, textOf, withSign, wordFor, type Cell as CellOf, type Row, type Shown, type Value, type Values } from "@gme/rules";
import { Checks, Clock, NumberField, Select, TextField, Track } from "@gme/ui";
import { tr, type RulesKey } from "@/lib/rulesWords";
import s from "./Sheet.module.css";

type Props = {
  cell: CellOf;
  /** Where it's found in formulas: "might", or "gear.weight" in a list. */
  id: string;
  shown: Shown;
  values: Values;
  row?: Row | undefined;
  hideLabel?: boolean;
  onChange: (value: Value) => void;
};
const of = (n: number, most: number) => tr("sheet.of", { n, most });

const inTicks = (each: number) => (n: number, most: number) => {
  const { full, more, boxes } = inBoxes(n, most, each);
  return more ? tr("sheet.ofNext", { n: full, most: boxes, more, each }) : of(full, boxes);
};

/** One thing on a sheet, to fill in or to read. */
export function Cell({ cell, id, shown, values, row, hideLabel = false, onChange }: Props) {
  const where = row ? row.values : values, label = cell.name || tr("sheet.noName");
  // In a list the rows are the lines, and the fields need an edge of their own.
  const lined = !row, common = { label, hideLabel };
  const control = () => {
    if (cell.type === "text") return <TextField {...common} look={lined ? "line" : "field"} multiline={!!cell.long} value={textOf(where, cell.id)} onChange={onChange} />;
    if (cell.type === "choice" && cell.many) return <Checks {...common} options={cell.options} chosen={chosenOf(where, cell)} onChange={onChange} />;
    const got = shown.get(id, row), most = shown.most(id, row), n = typeof got === "number" ? got : null;
    if (cell.type === "choice") return <Select {...common} lined={lined} value={String(n ?? 0)} options={cell.options.map((option, i) => ({ id: String(i), label: option }))} onChange={(i) => onChange(Number(i))} />;
    if (cell.type === "clock") return <Clock {...common} lined={lined} value={n ?? 0} most={cell.most} say={of} onChange={onChange} />;
    if (cell.type === "number") return <NumberField {...common} lined={lined} value={n ?? 0} least={cell.least ?? -1e6} most={most ?? 1e6} signed={!!cell.signed} word={wordFor(cell.words, n ?? 0)} onChange={onChange} />;
    if (cell.type === "track" && n !== null && most !== null) return <Track {...common} lined={lined} value={n} least={cell.least ?? 0} most={most} look={cell.look ?? "boxes"} {...(cell.each && { each: cell.each })} say={cell.each ? inTicks(cell.each) : of} onChange={onChange} />;
    const word = cell.type === "worked" && n !== null ? wordFor(cell.words, n) : null;
    const answer = cell.type === "worked" ? shown.worked(id, row) : null;
    return (
      <div className={s.worked} data-lined={lined || undefined}>
        <span className={hideLabel ? s.hidden : s.label}>{label}</span>
        <strong className={s.answer}>{n === null ? NOTHING : cell.type === "worked" && cell.signed ? withSign(n) : n}{word && <span className={s.word}> {word}</span>}</strong>
        {n === null && <span className={s.why}>{tr(`sheet.why.${answer && !answer.ok ? answer.why : "nothing"}` as RulesKey)}</span>}
      </div>
    );
  };
  return <>{control()}{cell.hint && !hideLabel && <p className={s.hint}>{cell.hint}</p>}</>;
}
