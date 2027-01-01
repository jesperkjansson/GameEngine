"use client";
import { createContext, memo, useCallback, useContext, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, Ellipsis } from "lucide-react";
import { say, type Part, type Rules } from "@gme/rules";
import { movePart, removePart, usedBy } from "@gme/rules/edit";
import { editRules, usedIds } from "@gme/core";
import { Button, Dialog, Menu } from "@gme/ui";
import { tr } from "@/lib/rulesWords";
import { useCampaign } from "@/lib/store";
import { EditPart } from "./EditPart";
import { useEditing } from "./editing";
import s from "./Edit.module.css";

/** Which part is open, and where focus goes once a change is on the page. */
export type Opened = { open: string | null; setOpen: (id: string | null) => void; fresh: string | null; setFresh: (id: string | null) => void; focus: (place: string) => void };
export const OpenedContext = createContext<Opened | null>(null);
export const useOpened = () => useContext(OpenedContext)!;
const called = (part: Part) => part.name || tr("sheet.noName");

/** The parts of a section, or the columns of a list: each opens where it stands. */
export function Rows({ parts, under = "", place, name, kinds, add }: { parts: Part[]; under?: string; /** What the page calls where more is added, for focus to go there. */ place: string; name: string; kinds: readonly Part["type"][]; add: (r: Rules, type: Part["type"], name: string, used: string[]) => { rules: Rules; id: string } }) {
  const { rules, sheet, shown, values, change, campaign } = useEditing(), { open, setOpen, fresh, setFresh, focus } = useOpened();
  const [asking, setAsking] = useState<{ id: string; name: string; by: string[] } | null>(null);

  function addOne(type: Part["type"]) {
    const added = add(rules, type, tr(`new.${type}`), usedIds(useCampaign.getState().campaign!, sheet.id));
    if (!added.id || change(() => added.rules)) return;
    setFresh(added.id);
    setOpen(added.id);
  }
  function remove(id: string) {
    setAsking(null);
    campaign((c) => editRules(c, (r) => removePart(r, sheet.id, id)));
    if (open === id || open?.startsWith(`${id}.`)) setOpen(null);
    focus(place);
  }
  function ask(id: string, part: Part) {
    const by = usedBy(sheet, [id]);
    if (by.length) setAsking({ id, name: called(part), by });
    else remove(id);
  }
  function move(id: string, by: -1 | 1) {
    change((r) => movePart(r, sheet.id, id, by));
    focus(id);
  }
  // The lines themselves stay as they are while something in one of them is written.
  const does = (id: string, what: Does) => {
    if (what === "open") { setFresh(null); setOpen(open === id || open?.startsWith(`${id}.`) ? null : id); }
    else if (what === "remove") ask(id, parts.find((p) => under + p.id === id)!);
    else move(id, what === "up" ? -1 : 1);
  };
  const latest = useRef(does);
  useLayoutEffect(() => { latest.current = does; });
  const onDo = useCallback((id: string, what: Does) => latest.current(id, what), []);
  return (
    <>
      <ul className={s.rows}>
        {parts.map((part) => {
          const id = under + part.id, isOpen = open === id || !!open?.startsWith(`${id}.`);
          const has = under || part.type === "list" || part.type === "roll" ? "" : say(part, id, shown, values).split("\n")[0]!;
          return (
            <li key={part.id} data-place={id} className={s.row} data-open={isOpen || undefined}>
              <Head id={id} name={called(part)} what={`${tr(`type.${part.type}`)}${has && `: ${has}`}`} isOpen={isOpen} isLast={!!under && parts.length === 1} onDo={onDo} />
              {isOpen && <EditPart part={part} id={id} isNew={fresh === id} />}
            </li>
          );
        })}
      </ul>
      <div data-place={place}><Menu label={name ? tr("edit.add", { name }) : tr("edit.add.first")} items={kinds.map((k) => ({ id: k, label: tr(`type.${k}`), onAction: () => addOne(k) }))} /></div>
      {asking && (
        <Dialog title={tr("edit.used", { name: asking.name })} isOpen onClose={() => setAsking(null)} actions={<><Button onPress={() => setAsking(null)}>{tr("edit.used.keep")}</Button><Button kind="main" onPress={() => remove(asking.id)}>{tr("edit.used.remove")}</Button></>}>
          <p>{tr("edit.used.by", { names: asking.by.join(", ") })}</p>
        </Dialog>
      )}
    </>
  );
}

type Does = "open" | "up" | "down" | "remove";
const Head = memo(function Head({ id, name, what, isOpen, isLast, onDo }: { id: string; name: string; what: string; isOpen: boolean; isLast: boolean; onDo: (id: string, what: Does) => void }) {
  return (
    <div className={s.top}>
      <button type="button" className={s.opener} aria-expanded={isOpen} onClick={() => onDo(id, "open")}>
        <ChevronDown aria-hidden className={s.arrow} />
        <span className={s.name}>{name}</span>
        <span className={s.what}>{what}</span>
      </button>
      <Menu label={tr("edit.menu", { name })} icon={<Ellipsis />} items={[
        { id: "up", label: tr("edit.up"), onAction: () => onDo(id, "up") },
        { id: "down", label: tr("edit.down"), onAction: () => onDo(id, "down") },
        { id: "remove", label: tr("edit.remove"), onAction: () => onDo(id, "remove"), isDisabled: isLast },
      ]} />
    </div>
  );
});
