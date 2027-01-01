"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { findPart, rowsOf, textOf, throwDice, withSign, type Ask, type List, type Result, type RollPart, type Row, type Sheet, type Shown, type Values } from "@gme/rules";
import { Button, Dialog, NumberField, Select, TextField, cx, frame } from "@gme/ui";
import { inWords, useRolls, type Done } from "@/lib/rolls";
import { tr } from "@/lib/rulesWords";
import { Die } from "./Die";
import s from "./Roll.module.css";

/** What is rolled with: a part, and the row it's in. */
export type With = { id: string; row?: string | undefined };
type Props = { part: RollPart; sheet: Sheet; values: Values; shown: Shown; who: string; campaign: string; /** Already chosen on the sheet. Without it the roll asks. */ chosen: With | null; /** What has been rolled already, see `atOnce`. */ first: Outcome | null; onClose: () => void };
type Way = With & { name: string };

/** Everything this roll can be made with. A list's column can be had in each of its rows. */
function ways({ roll }: RollPart, sheet: Sheet, values: Values): Way[] {
  return (roll.with ?? []).flatMap((id): Way[] => {
    const [first, column] = id.split(".");
    if (column === undefined) return [{ id, name: findPart(sheet, id)?.name ?? id }];
    const list = findPart(sheet, first!) as List;
    return rowsOf(values, first!).map((row, i) => ({ id, row: row.id, name: tr("roll.inList", { list: list.name, row: rowName(list, row) || tr("sheet.row", { n: i + 1 }) }) }));
  });
}
/** What a row is called: the first thing written in it. */
export const rowName = (list: List, row: Row) => list.parts.map((c) => (c.type === "text" ? textOf(row.values, c.id).split("\n")[0]!.trim() : "")).find(Boolean) ?? "";

const begin = (ask: Ask) => (ask.type === "choice" ? "0" : ask.start === undefined ? "" : String(ask.start));
/** What was answered. Undefined for something that isn't a number. */
function answer(ask: Ask, text: string): number | null | undefined {
  if (ask.type === "choice") return ask.options[Number(text)]!.value;
  const plain = text.trim().replace(/^[−–]/, "-").replace(",", ".");
  if (!plain) return null;
  return /^[+-]?\d{1,7}(\.\d+)?$/.test(plain) ? Number(plain) : undefined;
}

type Outcome = { thrown: Done; said: string } | { fault: string };
type Setup = Omit<Props, "chosen" | "first" | "onClose">;

/** Throws the dice, and writes it in the list of rolls. */
function perform({ part: { roll }, sheet, values, shown, who, campaign }: Setup, way: Way | undefined, asked: Record<string, number | null>): Outcome {
  const row = way?.row === undefined ? undefined : rowsOf(values, way.id.split(".")[0]!).find((r) => r.id === way.row);
  const thrown = throwDice(roll, { shown, it: way?.id, row, asked });
  if (!thrown.ok) return { fault: tr(`sheet.why.${thrown.why}`) };
  const value = way ? shown.get(way.id, row) : null, cell = way && findPart(sheet, way.id);
  const signed = (cell?.type === "number" || cell?.type === "worked") && cell.signed;
  const said = inWords(roll, thrown, way ? { name: way.name, value: typeof value !== "number" ? "" : signed ? withSign(value) : String(value) } : null);
  useRolls.getState().add({ campaign, who, said });
  return { thrown, said };
}
const find = (all: Way[], chosen: With | null) => Math.max(0, all.findIndex((w) => w.id === chosen?.id && w.row === chosen.row));

/** The dice fall at once when there is nothing to ask. Otherwise null, and the roll asks first. */
export function atOnce(setup: Setup, chosen: With | null): Outcome | null {
  const all = ways(setup.part, setup.sheet, setup.values);
  return setup.part.roll.ask?.length || (!chosen && all.length > 1) ? null : perform(setup, all[find(all, chosen)], {});
}

export function RollDialog({ chosen, first, onClose, ...setup }: Props) {
  const { part, sheet, values } = setup, { roll } = part, all = ways(part, sheet, values);
  const [at, setAt] = useState(() => find(all, chosen));
  const [asked, setAsked] = useState<Record<string, string>>(() => Object.fromEntries((roll.ask ?? []).map((a) => [a.id, begin(a)])));
  // A field settles its number on the same Enter that rolls, before the page is drawn again.
  const latest = useRef(asked);
  const [out, setOut] = useState<{ n: number; outcome: Outcome | null }>({ n: 0, outcome: first });
  const way = all[at], { outcome } = out;
  const said = outcome && "said" in outcome ? outcome.said : "";

  // Written into a line that is already there, so that it's read aloud also when the same is rolled twice.
  const aloud = useRef<HTMLParagraphElement>(null);
  useEffect(() => { aloud.current!.textContent = said; }, [said, out.n]);

  function go() {
    const answers = Object.fromEntries((roll.ask ?? []).map((a) => [a.id, answer(a, latest.current[a.id]!)]));
    const unclear = Object.values(answers).includes(undefined);
    setOut({ n: out.n + 1, outcome: unclear ? null : perform(setup, way, answers as Record<string, number | null>) });
  }
  // Enter in a field is as good as the button.
  const enter = (e: KeyboardEvent) => { if (e.key === "Enter" && (e.target as Element).tagName === "INPUT") go(); };
  const set = (id: string, text: string) => setAsked((latest.current = { ...latest.current, [id]: text }));

  return (
    <Dialog
      title={chosen && way ? tr("roll.withPart", { roll: part.name, part: way.name }) : part.name}
      isOpen readyToAct onClose={onClose}
      actions={<><Button onPress={onClose}>{tr("roll.close")}</Button><Button kind="main" onPress={go}>{outcome ? tr("roll.again") : tr("roll")}</Button></>}
    >
      <div className={s.roll} onKeyDown={enter}>
        {!chosen && all.length > 0 && <Select label={tr("roll.with")} value={String(at)} options={all.map((w, i) => ({ id: String(i), label: w.name }))} onChange={(i) => setAt(Number(i))} />}
        {roll.ask?.map((a) =>
          a.type === "choice" ? <Select key={a.id} label={a.name} value={asked[a.id]!} options={a.options.map((o, i) => ({ id: String(i), label: o.name }))} onChange={(i) => set(a.id, i)} />
          : a.start !== undefined ? <NumberField key={a.id} label={a.name} value={Number(asked[a.id])} least={a.least ?? -1e6} most={a.most ?? 1e6} onChange={(n) => set(a.id, String(n))} />
          : <TextField key={a.id} label={a.name} value={asked[a.id]!} onChange={(text) => set(a.id, text)} {...(answer(a, asked[a.id]!) === undefined && { error: tr("roll.number") })} />,
        )}
        {outcome && "fault" in outcome && <p className={s.fault} role="alert">{outcome.fault}</p>}
        {outcome && "thrown" in outcome && <Fallen key={out.n} roll={outcome.thrown} signed={!!roll.signed} />}
        <p ref={aloud} role="status" className={s.hidden} />
      </div>
    </Dialog>
  );
}

/** Seen here; the same is read aloud from the line above, once and in order. */
function Fallen({ roll: { pools, total, word, result, notes }, signed }: { roll: Done; signed: boolean }) {
  const line = (r: Result) => <p key={r.name} className={cx(s.result, s[r.kind ?? ""])}><strong>{r.name}</strong>{r.text && <span>{r.text}</span>}</p>;
  return (
    <div className={cx(frame, s.outcome)} aria-hidden="true">
      <div className={s.inside}>
        {pools.filter((p) => p.dice.length).map((p) => (
          <div key={p.id} className={s.pool}>
            {p.name && <span className={s.name}>{p.name}</span>}
            {p.dice.map((d, i) => <Die key={i} sides={p.sides} value={d.value} kept={d.kept} nth={i} />)}
          </div>
        ))}
        {total !== null && <p className={s.total}>{signed ? withSign(total) : total}{word && <span> {word}</span>}</p>}
        {result && line(result)}
        {notes.map(line)}
      </div>
    </div>
  );
}
