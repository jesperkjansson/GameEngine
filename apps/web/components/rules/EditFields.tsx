"use client";
import { useState, type ReactNode } from "react";
import { ArrowUp, Plus, X } from "lucide-react";
import { NOTHING, say, withSign, type Names } from "@gme/rules";
import { findPart } from "@gme/rules";
import { formulaFrom, formulaTo, namesFor, tidyName } from "@gme/rules/edit";
import { Button, IconButton, SuggestField, TextField, type TextFieldProps } from "@gme/ui";
import { problemWords, suggestNames } from "@/lib/formula";
import { tr } from "@/lib/rulesWords";
import { useEditing, type Editing } from "./editing";
import s from "./Edit.module.css";

/** The names a formula in this part can use, and what each is for the one looked at. */
function offered({ sheet, shown, values }: Editing, id: string): { names: Names; valueOf: (of: string) => string } {
  const valueOf = (of: string) => {
    const part = of.includes(".") ? undefined : findPart(sheet, of);
    return part && part.type !== "list" && part.type !== "roll" ? say(part, of, shown, values) : "";
  };
  return { names: namesFor(sheet, id), valueOf };
}

export type FormulaProps = {
  label: string;
  /** The part it's in, which decides what it can use. */
  of: string;
  formula: string | undefined;
  /** Keeps it, and says why if it can't be. */
  onKeep: (formula: string | undefined) => string | null;
  /** May be left empty. */
  optional?: boolean;
  answer?: number | null | undefined;
  signed?: boolean | undefined;
  hint?: string;
};

/** A formula, written with the names on the sheet. One that can't work isn't kept: the last that did stays until it's right. */
export function Formula({ label, of, formula, onKeep, optional = false, answer, signed, hint }: FormulaProps) {
  const editing = useEditing(), { names, valueOf } = offered(editing, of);
  // What is being written, and the formula it belongs to: changed from elsewhere, it no longer counts.
  const [draft, setDraft] = useState<{ text: string; at: string | undefined; error: string | null } | null>(null);
  const mine = draft && draft.at === formula ? draft : null;
  const text = mine ? mine.text : formula === undefined ? "" : formulaTo(formula, names);

  function write(next: string) {
    if (!next.trim()) {
      const error = optional ? onKeep(undefined) : tr("fault.unfinished");
      return setDraft({ text: next, at: optional && !error ? undefined : formula, error });
    }
    const read = formulaFrom(next, namesFor(editing.sheet, of, true)), error = read.ok ? onKeep(read.formula) : problemWords(read.problem);
    setDraft({ text: next, at: read.ok && !error ? read.formula : formula, error });
  }
  const said = answer === undefined ? hint : tr("edit.formula.for", { name: editing.who, value: answer === null ? NOTHING : signed ? withSign(answer) : answer });
  return <SuggestField label={label} value={text} onChange={write} suggest={suggestNames(names, valueOf)} error={mine?.error ?? undefined} hint={said} onLeave={() => { if (!mine?.error) setDraft(null); }} />;
}

/** Text in the rules. What can't be kept isn't, and it says why. `isName`: spaces nobody sees are gone once it's left. */
export function Kept({ value, onKeep, isName = false, ...rest }: Omit<TextFieldProps, "onChange" | "error" | "onBlur"> & { onKeep: (text: string) => string | null; isName?: boolean }) {
  const [why, setWhy] = useState<string | null>(null);
  return <TextField {...rest} value={value} onChange={(text) => setWhy(onKeep(text))} onBlur={() => { setWhy(null); if (isName && tidyName(value) !== value) onKeep(tidyName(value)); }} {...(why && { error: why })} />;
}

/** A number, or none. */
export function MaybeNumber({ label, value, whole, onChange }: { label: string; value: number | undefined; whole?: boolean; onChange: (n: number | undefined) => string | null }) {
  const [draft, setDraft] = useState<{ text: string; at: number | undefined; error: string | null } | null>(null);
  const mine = draft && draft.at === value ? draft : null, text = mine ? mine.text : value === undefined ? "" : String(value).replace("-", "−");
  function write(next: string) {
    const plain = next.trim().replace(/^[−–]/, "-").replace(",", ".");
    const right = !plain || (whole ? /^[+-]?\d{1,7}$/ : /^[+-]?\d{1,7}(\.\d+)?$/).test(plain), n = plain ? Number(plain) : undefined;
    const error = right ? onChange(n) : tr(whole ? "edit.optional" : "edit.number");
    setDraft({ text: next, at: error === null ? n : value, error });
  }
  return <TextField label={label} value={text} onChange={write} {...(mine?.error && { error: mine.error })} />;
}

/** Lines that belong together, such as what can be chosen: each can go up, and away. */
export function Lines<T>({ label, hint, items, nameOf, add, onAdd, onUp, onRemove, children }: {
  label: string; hint?: string; items: T[]; nameOf: (item: T, i: number) => string; add: string;
  onAdd: () => void; onUp?: (i: number) => void; onRemove?: (i: number) => string | null | void; children: (item: T, i: number) => ReactNode;
}) {
  const [why, setWhy] = useState<string | null>(null);
  return (
    <div role="group" aria-label={label} className={s.lines}>
      <span className={s.label} aria-hidden="true">{label}</span>
      {hint && <p className={s.hint}>{hint}</p>}
      {items.map((item, i) => (
        <div key={i} className={s.line}>
          <div className={s.fields}>{children(item, i)}</div>
          <div className={s.tools}>
            {onUp && <IconButton label={tr("edit.options.up", { name: nameOf(item, i) })} icon={<ArrowUp />} isDisabled={i === 0} onPress={() => onUp(i)} />}
            {onRemove && <IconButton label={tr("edit.options.remove", { name: nameOf(item, i) })} icon={<X />} onPress={() => setWhy(onRemove(i) ?? null)} />}
          </div>
        </div>
      ))}
      {why && <p role="alert" className={s.why}>{why}</p>}
      <div><Button kind="quiet" onPress={() => { setWhy(null); onAdd(); }}><Plus aria-hidden />{add}</Button></div>
    </div>
  );
}
export const without = <T,>(all: T[], i: number): T[] => all.filter((_, n) => n !== i);
export const up = <T,>(all: T[], i: number): T[] => (i > 0 ? [...all.slice(0, i - 1), all[i]!, all[i - 1]!, ...all.slice(i + 1)] : all);
export const at = <T,>(all: T[], i: number, item: T): T[] => all.map((x, n) => (n === i ? item : x));
