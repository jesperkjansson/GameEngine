"use client";
import { useEffect, useRef } from "react";
import { editOptions } from "@gme/core";
import { LIMITS, type Cell, type Part, type Shown } from "@gme/rules";
import { addColumn, editPart, turnInto, type Patch } from "@gme/rules/edit";
import { Checks, NumberField, Select, TextField } from "@gme/ui";
import { tr } from "@/lib/rulesWords";
import { EditRoll } from "./EditRoll";
import { Formula, Lines, MaybeNumber, up, without } from "./EditFields";
import { Rows } from "./EditRows";
import { useEditing } from "./editing";
import s from "./Edit.module.css";

export const CELLS = ["number", "text", "choice", "track", "clock", "worked"] as const;
type Kind<T extends Part["type"]> = Extract<Part, { type: T }>;
type Put = (patch: Patch) => string | null;

/** Everything about one part. `id` is where it's found, a list's column as `list.column`. */
export function EditPart({ part, id, isNew }: { part: Part; id: string; isNew: boolean }) {
  const { sheet, change } = useEditing(), name = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  // Something just made waits for its name.
  useEffect(() => { if (isNew) { name.current!.focus(); name.current!.select(); } }, [isNew]);
  const put: Put = (patch) => change((r) => editPart(r, sheet.id, id, patch), `rules:${sheet.id}:${id}:${Object.keys(patch).join()}`);
  const inList = id.includes(".");
  const places = [!!part.joined, !!part.wide].flatMap((on, i) => (on ? [i] : []));
  return (
    <div className={s.form}>
      <TextField label={tr("edit.name")} value={part.name} onChange={(v) => put({ name: v })} inputRef={name} />
      {part.type !== "list" && part.type !== "roll" && <Kinds part={part} id={id} />}
      <Own part={part} id={id} put={put} />
      {!inList && part.type !== "roll" && <div className={s.whole}><TextField label={tr("edit.hint")} value={part.hint ?? ""} onChange={(v) => put({ hint: v || undefined })} /></div>}
      {!inList && part.type !== "list" && <div className={s.whole}><Checks label={tr("edit.place")} options={[tr("edit.joined"), tr("edit.wide")]} chosen={places} onChange={(on) => put({ joined: on.includes(0) || undefined, wide: on.includes(1) || undefined })} /></div>}
    </div>
  );
}

function Kinds({ part, id }: { part: Cell; id: string }) {
  const { sheet, change } = useEditing();
  // What can't be: shown where it was asked for, and gone at the next change that can.
  const why = useRef<HTMLParagraphElement>(null);
  return (
    <div>
      <Select label={tr("edit.type")} value={part.type} options={CELLS.map((c) => ({ id: c, label: tr(`type.${c}`) }))} onChange={(type) => { why.current!.textContent = change((r) => turnInto(r, sheet.id, id, type as Cell["type"])); }} />
      <p ref={why} role="alert" className={s.why} />
    </div>
  );
}

const answerOf = (got: ReturnType<Shown["get"]>) => (typeof got === "number" ? got : null);

function Own({ part, id, put }: { part: Part; id: string; put: Put }) {
  const { shown } = useEditing(), inList = id.includes(".");
  const number = (key: "least" | "start", label: string, whole = false) => <MaybeNumber label={label} whole={whole} value={(part as Kind<"number">)[key]} onChange={(n) => put({ [key]: n })} />;
  switch (part.type) {
    case "number":
      return <>
        {number("least", tr("edit.least"))}
        <Formula label={tr("edit.most")} of={id} optional formula={part.most} hint={tr("edit.formula.or")} onKeep={(most) => put({ most })} />
        {number("start", tr("edit.start"))}
        <Signed part={part} put={put} />
        <Words words={part.words} put={(words) => put({ words })} />
      </>;
    case "text": return <Checks label={tr("edit.shown")} options={[tr("edit.long")]} chosen={part.long ? [0] : []} onChange={(on) => put({ long: on.length > 0 || undefined })} />;
    case "choice": return <><Checks label={tr("edit.shown")} options={[tr("edit.many")]} chosen={part.many ? [0] : []} onChange={(on) => put({ many: on.length > 0 || undefined })} /><Options part={part} id={id} /></>;
    case "track":
      return <>
        <Formula label={tr("edit.mostBoxes")} of={id} formula={part.most} {...(!inList && { answer: shown.most(id) })} onKeep={(most) => put({ most })} />
        {number("start", tr("edit.start"), true)}
        <Select label={tr("edit.look")} value={part.look ?? "boxes"} options={[{ id: "boxes", label: tr("edit.look.boxes") }, { id: "line", label: tr("edit.look.line") }]} onChange={(look) => put({ look: look === "line" ? "line" : undefined })} />
        {part.look === "line" ? number("least", tr("edit.least"), true) : <MaybeNumber label={tr("edit.each")} whole value={part.each} onChange={(each) => put({ each })} />}
      </>;
    case "clock": return <NumberField label={tr("edit.parts")} value={part.most} least={1} most={LIMITS.clock} onChange={(most) => put({ most })} />;
    case "worked":
      return <>
        <div className={s.whole}><Formula label={tr("edit.formula")} of={id} formula={part.formula} {...(!inList && { answer: answerOf(shown.get(id)) })} signed={part.signed} onKeep={(formula) => put({ formula })} /></div>
        <p className={s.hint}>{tr("edit.formula.help", { example: "down(12 / 5) + 1" })}</p>
        <Signed part={part} put={put} />
        <Words words={part.words} put={(words) => put({ words })} />
      </>;
    case "list": return <Columns list={part} id={id} />;
    case "roll": return <EditRoll part={part} put={(roll) => put({ roll })} />;
  }
}
const Signed = ({ part, put }: { part: Kind<"number"> | Kind<"worked">; put: Put }) => <Checks label={tr("edit.shown")} options={[tr("edit.signed")]} chosen={part.signed ? [0] : []} onChange={(on) => put({ signed: on.length > 0 || undefined })} />;

/** "+3 is Good". */
export function Words({ words = {}, put }: { words?: Record<string, string> | undefined; put: (words: Record<string, string> | undefined) => string | null }) {
  const all = Object.entries(words).map(([n, word]) => ({ n: Number(n), word })).toSorted((a, b) => a.n - b.n);
  const keep = (next: typeof all) => put(next.length ? Object.fromEntries(next.map((x) => [String(x.n), x.word])) : undefined);
  return (
    <div className={s.whole}>
      <Lines label={tr("edit.words")} items={all} nameOf={(x) => x.word || String(x.n)} add={tr("edit.words.add")} onAdd={() => keep([...all, { n: (all.at(-1)?.n ?? -1) + 1, word: "" }])} onRemove={(i) => keep(without(all, i))}>
        {(x, i) => <>
          <NumberField label={tr("edit.words.number")} value={x.n} least={-1e6} most={1e6} onChange={(n) => { if (!all.some((y) => y.n === n)) keep(all.map((y, k) => (k === i ? { ...y, n: Math.trunc(n) } : y))); }} />
          <TextField label={tr("edit.words.word")} value={x.word} onChange={(word) => keep(all.map((y, k) => (k === i ? { ...y, word } : y)))} />
        </>}
      </Lines>
    </div>
  );
}

/** What can be chosen. Everyone keeps what they had, whatever is moved or taken away. */
function Options({ part, id }: { part: Kind<"choice">; id: string }) {
  const { sheet, change, campaign } = useEditing(), { options } = part, all = options.map((_, i) => i);
  const put = (next: string[], from: number[]) => campaign((c) => editOptions(c, sheet.id, id, next, from));
  return (
    <div className={s.whole}>
      <Lines
        label={tr("edit.options")} hint={tr("edit.options.hint")} items={options} nameOf={(o, i) => o || tr("edit.options.one", { n: i + 1 })} add={tr("edit.options.add")}
        onAdd={() => { if (options.length < LIMITS.options) put([...options, tr("new.option", { n: options.length + 1 })], [...all, -1]); }}
        onUp={(i) => put(up(options, i), up(all, i))}
        {...(options.length > 1 && { onRemove: (i: number) => put(without(options, i), without(all, i)) })}
      >
        {(option, i) => <TextField hideLabel label={tr("edit.options.one", { n: i + 1 })} value={option} onChange={(v) => change((r) => editPart(r, sheet.id, id, { options: options.map((o, k) => (k === i ? v : o)) }), `rules:${sheet.id}:${id}:${i}`)} />}
      </Lines>
    </div>
  );
}

function Columns({ list, id }: { list: Kind<"list">; id: string }) {
  const { sheet } = useEditing();
  return (
    <div className={s.whole}>
      <span className={s.label}>{tr("edit.columns")}</span>
      <Rows parts={list.parts} under={`${id}.`} place={`add:${id}`} name={list.name} kinds={CELLS} add={(r, type, name) => addColumn(r, sheet.id, id, type as Cell["type"], name)} />
    </div>
  );
}
