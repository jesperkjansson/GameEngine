"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { editRules, giveSheet, usedSheets, type Id } from "@gme/core";
import { readRules, type Rules, type Sheet, type Shown, type Values } from "@gme/rules";
import { addPart, addSection, addSheet, editSection, editSheet, moveSection, newFault, removeSection, removeSheet, usedBy } from "@gme/rules/edit";
import { Button, Dialog, IconButton } from "@gme/ui";
import { faultWords } from "@/lib/formula";
import { tr } from "@/lib/rulesWords";
import { useCampaign } from "@/lib/store";
import { Kept } from "./EditFields";
import { CELLS } from "./EditPart";
import { OpenedContext, Rows } from "./EditRows";
import { EditingContext, type Editing } from "./editing";
import s from "./Edit.module.css";

const KINDS = [...CELLS, "list", "roll"] as const;

/** The sheet as something to change: what's changed here is the campaign's own copy of its rules. */
export function EditSheet({ id, rules, sheet, values, shown, who }: { id: Id; rules: Rules; sheet: Sheet; values: Values; shown: Shown; who: string }) {
  const campaign = useCampaign((c) => c.change), all = useRef<HTMLDivElement>(null), next = useRef<string | null>(null);
  const [open, setOpen] = useState<string | null>(null), [fresh, setFresh] = useState<string | null>(null);
  const [asking, setAsking] = useState<{ id: string; name: string; by: string[] } | null>(null);
  const focus = (place: string) => { next.current = place; };
  useEffect(() => {
    if (!next.current) return;
    const place = next.current;
    next.current = null;
    // After a menu has closed and given focus back to where it was, which may be gone.
    const timer = setTimeout(() => all.current?.querySelector<HTMLElement>(`[data-place="${CSS.escape(place)}"] :is(button, input)`)?.focus(), 50);
    return () => clearTimeout(timer);
  }, [rules]);

  const editing = useMemo<Editing>(() => ({
    rules, sheet, values, shown, who, campaign,
    change(fn, merge) {
      const after = fn(rules);
      if (!readRules(after).ok) return tr("fault.cannot");
      const fault = newFault(rules, after);
      if (fault) {
        const words = faultWords(fault, after.sheets.find((x) => x.id === sheet.id) ?? sheet);
        return "part" in fault && fault.type !== "formula" && fault.part ? tr("fault.in", { part: fault.part, what: words }) : words;
      }
      campaign((c) => editRules(c, () => after), merge);
      return null;
    },
  }), [rules, sheet, values, shown, who, campaign]);

  function remove(section: string) {
    setAsking(null);
    campaign((c) => editRules(c, (r) => removeSection(r, sheet.id, section)));
    focus("section:add");
  }
  const swap = (section: string, by: -1 | 1) => { editing.change((r) => moveSection(r, sheet.id, section, by)); focus(`section:${section}`); };
  return (
    <EditingContext value={editing}>
      <OpenedContext value={{ open, setOpen, fresh, setFresh, focus }}>
        <div ref={all} className={s.edit}>
          <p className={s.reach}>{tr("edit.reach", { name: sheet.name })}</p>
          {sheet.sections.map((section, i) => {
            const title = section.title || tr("edit.section.none");
            return (
              <div key={section.id} role="group" aria-label={title} className={s.section}>
                <div className={s.heading} data-place={`section:${section.id}`}>
                  <Kept isName hideLabel look="line" label={tr("edit.section")} placeholder={tr("edit.section.none")} value={section.title} onKeep={(v) => editing.change((r) => editSection(r, sheet.id, section.id, v), `rules:${sheet.id}:section:${section.id}`)} />
                  <IconButton label={tr("edit.options.up", { name: title })} icon={<ArrowUp />} isDisabled={i === 0} onPress={() => swap(section.id, -1)} />
                  <IconButton label={`${title}: ${tr("edit.down")}`} icon={<ArrowDown />} isDisabled={i === sheet.sections.length - 1} onPress={() => swap(section.id, 1)} />
                  <IconButton label={tr("edit.options.remove", { name: title })} icon={<X />} onPress={() => { if (section.parts.length) setAsking({ id: section.id, name: title, by: usedBy(sheet, section.parts.map((p) => p.id)) }); else remove(section.id); }} />
                </div>
                <Rows parts={section.parts} place={`add:section:${section.id}`} name={section.title} kinds={KINDS} add={(r, type, name, used) => addPart(r, sheet.id, section.id, type, name, used)} />
              </div>
            );
          })}
          <div data-place="section:add"><Button onPress={() => { const added = addSection(rules, sheet.id, tr("edit.section.new")); if (!editing.change(() => added.rules)) focus(`section:${added.id}`); }}><Plus aria-hidden />{tr("edit.section.add")}</Button></div>
          <div className={s.kinds}>
            <Kept isName label={tr("edit.sheet")} value={sheet.name} onKeep={(v) => editing.change((r) => editSheet(r, sheet.id, v), `rules:${sheet.id}:name`)} />
            <div className={s.buttons}>
              <Button kind="quiet" onPress={() => campaign((c) => { const added = addSheet(rules, tr("edit.sheet.new", { n: rules.sheets.length + 1 }), usedSheets(c)); return giveSheet(editRules(c, () => added.rules), id, added.id); })}><Plus aria-hidden />{tr("edit.sheet.add")}</Button>
              {rules.sheets.length > 1 && <Button kind="quiet" onPress={() => campaign((c) => { const left = removeSheet(rules, sheet.id); return giveSheet(editRules(c, () => left), id, left.sheets[0]!.id); })}>{tr("edit.sheet.remove")}</Button>}
            </div>
          </div>
          {asking && (
            <Dialog title={tr("edit.used", { name: asking.name })} isOpen onClose={() => setAsking(null)} actions={<><Button onPress={() => setAsking(null)}>{tr("edit.used.keep")}</Button><Button kind="main" onPress={() => remove(asking.id)}>{tr("edit.used.remove")}</Button></>}>
              <p>{asking.by.length ? tr("edit.used.by", { names: asking.by.join(", ") }) : tr("edit.section.holds")}</p>
            </Dialog>
          )}
        </div>
      </OpenedContext>
    </EditingContext>
  );
}
