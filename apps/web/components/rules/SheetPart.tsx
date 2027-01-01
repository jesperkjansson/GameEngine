"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { Dices, Pencil, Plus, X } from "lucide-react";
import { editValues, giveSheet, rulesOf, sheetOf, type Id } from "@gme/core";
import { addRow, removeRow, rowsOf, partsOf, setValue, show, type List, type Part, type Place, type RollPart, type Sheet, type Shown, type Value, type Values } from "@gme/rules";
import { Button, IconButton, Select } from "@gme/ui";
import { tr } from "@/lib/rulesWords";
import { useNarrow } from "@/lib/media";
import { useCampaign } from "@/lib/store";
import { Cell } from "./Cell";
import { RollDialog, atOnce, rowName, type With } from "./RollDialog";
import { RollLog } from "./RollLog";
import s from "./Sheet.module.css";

const EditSheet = dynamic(() => import("./EditSheet").then((m) => m.EditSheet), { ssr: false });

/** Who may have a sheet. A clue has nothing to roll with. */
const MAY = new Set(["hero", "person", "item", "group"]);

/** Someone's sheet, or the way to give them one. */
export function SheetPart({ id }: { id: Id }) {
  const campaign = useCampaign((c) => c.campaign)!;
  const change = useCampaign((c) => c.change);
  const has = sheetOf(campaign, id);
  if (has) return <Filled id={id} {...has} />;
  const rules = rulesOf(campaign);
  if (!rules || !MAY.has(campaign.entities[id]!.kind)) return null;
  return (
    <div className={s.give}>
      {rules.sheets.map((sheet) => <Button key={sheet.id} kind="quiet" onPress={() => change((c) => giveSheet(c, id, sheet.id))}><Plus aria-hidden />{tr("sheet.give", { name: sheet.name })}</Button>)}
    </div>
  );
}

type Sheeted = { id: Id; sheet: Sheet; values: Values; shown: Shown; set: (part: string, value: Value, place?: Place) => void; edit: (fn: (v: Values) => Values) => void; roll: (part: RollPart, chosen: With | null) => void };

function Filled({ id, rules, sheet, values }: { id: Id } & NonNullable<ReturnType<typeof sheetOf>>) {
  const campaign = useCampaign((c) => c.campaign!.id);
  const who = useCampaign((c) => c.campaign!.entities[id]!.name) || tr("sheet.noName");
  const [rolling, setRolling] = useState<{ part: RollPart; chosen: With | null; first: ReturnType<typeof atOnce> } | null>(null);
  const change = useCampaign((c) => c.change);
  const [editing, setEditing] = useState(false);
  const shown = useMemo(() => show(sheet, values), [sheet, values]);
  const sheeted: Sheeted = {
    id, sheet, values, shown,
    roll: (part, chosen) => setRolling({ part, chosen, first: atOnce({ part, sheet, values, shown, who, campaign }, chosen) }),
    edit: (fn) => change((c) => editValues(c, id, fn)),
    // What is written quickly in one place is one step to undo.
    set: (part, value, place) => change((c) => editValues(c, id, (v) => setValue(v, part, value, place)), `sheet:${id}:${place?.list ?? ""}:${place?.row ?? ""}:${part}`),
  };
  return (
    <section aria-labelledby="sheet" className={s.sheet}>
      <div className={s.head}>
        <h2 id="sheet" className={s.title}>{tr("sheet")}</h2>
        {rules.sheets.length > 1 && <Select hideLabel label={tr("sheet.kind")} value={sheet.id} options={rules.sheets.map((x) => ({ id: x.id, label: x.name }))} onChange={(to) => change((c) => giveSheet(c, id, to))} />}
        <span className={s.change}><Button kind={editing ? "main" : "quiet"} onPress={() => setEditing(!editing)}>{!editing && <Pencil aria-hidden />}{tr(editing ? "edit.done" : "edit")}</Button></span>
      </div>
      {editing ? <EditSheet key={sheet.id} id={id} rules={rules} sheet={sheet} values={values} shown={shown} who={who} /> : sheet.sections.map((section) => (
        <div key={section.id} className={s.section}>
          {section.title && <h3 className={s.heading}>{section.title}</h3>}
          <div className={s.parts}>
            {together(section.parts).map((group) => (
              <div key={group[0]!.id} className={s.group} data-wide={group[0]!.wide || group[0]!.type === "list" || undefined}>
                {group.map((part) => <One key={part.id} part={part} {...sheeted} />)}
              </div>
            ))}
          </div>
        </div>
      ))}
      <RollLog campaign={campaign} />
      {rolling && <RollDialog {...rolling} sheet={sheet} values={values} shown={shown} who={who} campaign={campaign} onClose={() => setRolling(null)} />}
      <div>{editing ? <Button onPress={() => setEditing(false)}>{tr("edit.done")}</Button> : <Button kind="quiet" onPress={() => change((c) => giveSheet(c, id, null))}>{tr("sheet.take")}</Button>}</div>
    </section>
  );
}

/** Parts that are joined to the one before, with it. */
const together = (parts: Part[]) =>
  parts.reduce<Part[][]>((all, part) => (part.joined && all.length ? [...all.slice(0, -1), [...all.at(-1)!, part]] : [...all, [part]]), []);

function One({ part, ...sheeted }: { part: Part } & Sheeted) {
  if (part.type === "roll") return <div><Button onPress={() => sheeted.roll(part, null)}><Dices aria-hidden />{part.name}</Button></div>;
  if (part.type === "list") return <ListPart list={part} {...sheeted} />;
  return (
    <div className={s.rolled}>
      <div className={s.part}><Cell cell={part} id={part.id} shown={sheeted.shown} values={sheeted.values} hideLabel={!!part.joined} onChange={(value) => sheeted.set(part.id, value)} /></div>
      <Rollers {...sheeted} id={part.id} name={part.name} />
    </div>
  );
}

/** A die beside what can be rolled with. */
function Rollers({ id, name, row, said = false, sheet, roll }: { id: string; name: string; row?: string; /** With its name on it, where there is more than one. */ said?: boolean } & Sheeted) {
  return partsOf(sheet).filter((p): p is RollPart => p.type === "roll" && !!p.roll.with?.includes(id)).map((p) => {
    const label = tr("roll.withPart", { roll: p.name, part: name }), press = () => roll(p, { id, row });
    return said ? <Button key={p.id} kind="quiet" aria-label={label} onPress={press}><Dices aria-hidden />{p.name}</Button> : <IconButton key={p.id} label={label} icon={<Dices />} onPress={press} />;
  });
}
const WIDTHS = { text: "minmax(7em, 2fr)", choice: "minmax(7em, 1fr)", number: "9em", track: "minmax(9em, 2fr)", clock: "5em", worked: "4em" } as const;
/** About as wide as each needs to be, in letters. More than fit beside each other, and every row becomes a card. */
const NEEDS = { text: 11, choice: 9, number: 9, track: 11, clock: 5, worked: 5 } as const, ROOM = 36;
const inCards = (list: List) => list.parts.reduce((n, c) => n + NEEDS[c.type] + (c.type === "track" && c.each ? 12 : 0), 0) > ROOM || (list.parts.length > 1 && list.parts.some((c) => c.type === "text" && c.long));

function ListPart({ list, ...sheeted }: { list: List } & Sheeted) {
  const { sheet, values, shown, set, edit } = sheeted;
  const rows = rowsOf(values, list.id), narrow = useNarrow();
  const all = useRef<HTMLDivElement>(null), add = useRef<HTMLDivElement>(null);
  /** Where focus goes once the rows are as they will be. */
  const next = useRef<{ row: Id } | "add" | null>(null);
  useEffect(() => {
    if (!next.current) return;
    const place = next.current === "add" ? add.current : all.current!.querySelector(`[data-row="${CSS.escape(next.current.row)}"]`);
    next.current = null;
    place?.querySelector<HTMLElement>("input, textarea, select, button, [tabindex]")?.focus();
  }, [values]);
  const alone = list.parts.length === 1;
  const cards = narrow || (!alone && inCards(list));
  const columns = alone ? "minmax(0, 1fr) auto" : cards ? undefined : `${list.parts.map((c) => WIDTHS[c.type]).join(" ")} auto`;

  return (
    <div role="group" aria-label={list.name} className={s.list}>
      <span className={s.label} aria-hidden="true">{list.name}</span>
      {list.hint && <p className={s.hint}>{list.hint}</p>}
      <div ref={all} className={s.rows}>
        {rows.map((row, i) => (
          <div key={row.id} data-row={row.id} className={s.row} data-card={(cards && !alone) || undefined} style={{ gridTemplateColumns: columns }}>
            {list.parts.map((cell) => (
              <div key={cell.id} className={s.part} data-type={cell.type} data-long={(cell.type === "text" && cell.long) || undefined}>
                <Cell cell={cell} id={`${list.id}.${cell.id}`} shown={shown} values={values} row={row} hideLabel={alone || (!cards && i > 0)} onChange={(value) => set(cell.id, value, { list: list.id, row: row.id })} />
              </div>
            ))}
            <div className={s.remove}>
              {list.parts.map((cell) => <Rollers key={cell.id} {...sheeted} said={cards} id={`${list.id}.${cell.id}`} row={row.id} name={rowName(list, row) || tr("sheet.row", { n: i + 1 })} />)}
              <IconButton label={tr("sheet.remove", { name: rowName(list, row) || tr("sheet.row", { n: i + 1 }) })} icon={<X />} onPress={() => { next.current = "add"; edit((v) => removeRow(v, list.id, row.id)); }} />
            </div>
          </div>
        ))}
      </div>
      <div ref={add}>
        <Button kind="quiet" onPress={() => edit((v) => { const added = addRow(sheet, v, list.id); next.current = { row: added.id }; return added.values; })}><Plus aria-hidden />{tr("sheet.add", { name: list.name })}</Button>
      </div>
    </div>
  );
}
