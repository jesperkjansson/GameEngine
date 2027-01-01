"use client";
import { findPart, nameOf, partsOf, type Ask, type Pool, type Result, type Roll, type RollPart } from "@gme/rules";
import { newId, patched, taken } from "@gme/rules/edit";
import { Checks, NumberField, Select, TextField } from "@gme/ui";
import { tr } from "@/lib/rulesWords";
import { Formula, Lines, MaybeNumber, at, up, without } from "./EditFields";
import { Words } from "./EditPart";
import { useEditing } from "./editing";
import s from "./Edit.module.css";

type Put = (roll: Roll) => string | null;
const SIDES = [4, 6, 8, 10, 12, 20, 100];

/** A roll: what with, what's asked, which dice, the sum, and what it means. */
export function EditRoll({ part, put }: { part: RollPart; put: Put }) {
  const { sheet } = useEditing(), { roll } = part;
  /** What is set to nothing is taken away. */
  const set = (patch: { [K in keyof Roll]?: Roll[K] | undefined }) => {
    const empty = Object.entries(patch).filter(([, v]) => Array.isArray(v) && !v.length).map(([k]) => [k, undefined]);
    return put(patched(roll, { ...patch, ...Object.fromEntries(empty) }));
  };
  const withs = partsOf(sheet).flatMap((p) => {
    const may = (type: string, many?: boolean) => ["number", "choice", "track", "clock", "worked"].includes(type) && !many;
    if (p.type === "list") return p.parts.filter((c) => may(c.type, c.type === "choice" && c.many)).map((c) => `${p.id}.${c.id}`);
    return may(p.type, p.type === "choice" && p.many) ? [p.id] : [];
  });
  const many = [...new Set((roll.with ?? []).filter((id) => findPart(sheet, id)))];
  const ids = () => taken(sheet);
  const results = (key: "results" | "notes", label: string, add: string) => {
    const all = roll[key] ?? [], keep = (next: Result[]) => set({ [key]: next });
    return (
      <Lines label={label} items={all} nameOf={(r) => r.name} add={add} onAdd={() => keep([...all, { when: "1", name: tr("new.result") }])} onUp={(i) => keep(up(all, i))} onRemove={(i) => keep(without(all, i))}>
        {(r, i) => {
          const one = (patch: { [K in keyof Result]?: Result[K] | undefined }) => keep(at(all, i, patched(r, patch)));
          return <>
            <TextField label={tr("edit.name")} value={r.name} onChange={(name) => one({ name })} />
            <Formula label={tr("edit.roll.when")} of={part.id} formula={r.when} hint={tr("edit.roll.when.hint")} onKeep={(when) => one({ when: when! })} />
            <TextField label={tr("edit.roll.text")} value={r.text ?? ""} onChange={(text) => one({ text: text || undefined })} />
            {key === "results" && <Select label={tr("edit.roll.kind")} value={r.kind ?? "none"} options={(["none", "good", "mixed", "bad"] as const).map((k) => ({ id: k, label: tr(`edit.roll.kind.${k}`) }))} onChange={(k) => one({ kind: k === "none" ? undefined : (k as Result["kind"]) })} />}
          </>;
        }}
      </Lines>
    );
  };
  const asks = roll.ask ?? [], ask = (i: number, next: Ask) => set({ ask: at(asks, i, next) }), die = (i: number, next: Pool) => set({ dice: at(roll.dice, i, next) });
  return (
    <div className={s.whole}>
      <div className={s.roll}>
        {withs.length ? <Checks label={tr("edit.roll.with")} options={withs.map((id) => nameOf(sheet, id))} chosen={many.map((id) => withs.indexOf(id)).filter((i) => i >= 0)} onChange={(on) => set({ with: on.map((i) => withs[i]!) })} /> : <p className={s.hint}>{tr("edit.roll.with.none")}</p>}
        <Lines label={tr("edit.roll.ask")} items={asks} nameOf={(a) => a.name} add={tr("edit.roll.ask.add")} onAdd={() => { const name = tr("new.ask"); set({ ask: [...asks, { id: newId(name, ids()), name, type: "number", start: 0 }] }); }} onUp={(i) => set({ ask: up(asks, i) })} onRemove={(i) => set({ ask: without(asks, i) })}>
          {(a, i) => <>
            <TextField label={tr("edit.name")} value={a.name} onChange={(name) => ask(i, { ...a, name })} />
            <Select label={tr("edit.type")} value={a.type} options={[{ id: "number", label: tr("edit.roll.ask.number") }, { id: "choice", label: tr("edit.roll.ask.choice") }]} onChange={(type) => ask(i, type === "number" ? { id: a.id, name: a.name, type, start: 0 } : { id: a.id, name: a.name, type: "choice", options: [0, 1].map((n) => ({ name: tr("new.option", { n: n + 1 }), value: n })) })} />
            {a.type === "number" ? (["start", "least", "most"] as const).map((key) => <MaybeNumber key={key} label={tr(`edit.${key}`)} value={a[key]} onChange={(n) => ask(i, patched(a, { [key]: n }))} />) : (
              <div className={s.whole}>
                <Lines label={tr("edit.options")} items={a.options} nameOf={(o) => o.name} add={tr("edit.options.add")} onAdd={() => ask(i, { ...a, options: [...a.options, { name: tr("new.option", { n: a.options.length + 1 }), value: a.options.length }] })} onUp={(k) => ask(i, { ...a, options: up(a.options, k) })} {...(a.options.length > 1 && { onRemove: (k: number) => ask(i, { ...a, options: without(a.options, k) }) })}>
                  {(o, k) => <>
                    <TextField label={tr("edit.name")} value={o.name} onChange={(name) => ask(i, { ...a, options: at(a.options, k, { ...o, name }) })} />
                    <NumberField label={tr("edit.roll.ask.value")} value={o.value} least={-1e6} most={1e6} onChange={(value) => ask(i, { ...a, options: at(a.options, k, { ...o, value }) })} />
                  </>}
                </Lines>
              </div>
            )}
          </>}
        </Lines>
        <Lines label={tr("edit.roll.dice")} items={roll.dice} nameOf={(d) => d.name ?? tr("new.dice")} add={tr("edit.roll.dice.add")} onAdd={() => { const name = tr("new.dice"); set({ dice: [...roll.dice, { id: newId(name, ids()), name: `${name} ${roll.dice.length + 1}`, count: "1", sides: 6 }] }); }} {...(roll.dice.length > 1 && { onRemove: (i: number) => set({ dice: without(roll.dice, i) }) })}>
          {(d, i) => <>
            <TextField label={tr("edit.name")} value={d.name ?? ""} onChange={(name) => die(i, patched(d, { name: name || undefined }))} />
            <Formula label={tr("edit.roll.count")} of={part.id} formula={d.count} onKeep={(count) => die(i, { ...d, count: count! })} />
            <Select label={tr("edit.roll.sides")} value={typeof d.sides === "number" && SIDES.includes(d.sides) ? String(d.sides) : d.sides === "fate" ? "fate" : "worked"} options={[...SIDES.map((n) => ({ id: String(n), label: `d${n}` })), { id: "fate", label: tr("edit.roll.sides.fate") }, { id: "worked", label: tr("edit.roll.sides.worked") }]} onChange={(to) => die(i, { ...d, sides: to === "fate" ? to : to === "worked" ? String(typeof d.sides === "number" ? d.sides : 6) : Number(to) })} />
            {d.sides !== "fate" && !(typeof d.sides === "number" && SIDES.includes(d.sides)) && <Formula label={tr("edit.roll.sides.formula")} of={part.id} formula={String(d.sides)} onKeep={(sides) => die(i, { ...d, sides: sides! })} />}
            <Formula label={tr("edit.roll.keep")} of={part.id} optional formula={d.keep} hint={tr("edit.roll.keep.hint")} onKeep={(keep) => die(i, patched(d, { keep }))} />
          </>}
        </Lines>
        <Formula label={tr("edit.roll.total")} of={part.id} optional formula={roll.total} hint={tr("edit.formula.help", { example: `sum(${roll.dice[0]!.name || tr("new.dice")}) + 2` })} onKeep={(total) => set({ total })} />
        <Checks label={tr("edit.shown")} options={[tr("edit.signed")]} chosen={roll.signed ? [0] : []} onChange={(on) => set({ signed: on.length > 0 || undefined })} />
        {results("results", tr("edit.roll.results"), tr("edit.roll.results.add"))}
        {results("notes", tr("edit.roll.notes"), tr("edit.roll.notes.add"))}
        <Words words={roll.words} put={(words) => set({ words })} />
      </div>
    </div>
  );
}
