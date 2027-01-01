import { useState, type KeyboardEvent } from "react";
import { Dices, Undo2 } from "lucide-react";
import { Button, IconButton, TextField } from "@gme/ui";
import type { Draft } from "@/lib/draft";
import { t } from "@/lib/i18n";
import s from "./Answer.module.css";

export type Fields = {
  draft: Draft;
  /** Whose idea the die gave, by "clues.1". */
  source: Record<string, string | undefined>;
  onChange: (id: string, field: number, text: string) => void;
  onRoll: (id: string, field: number) => void;
  onBringBack: (id: string, field: number) => void;
};
type Props = Fields & { id: string; field: number; /** What it's called, when there are several. */ name?: string; ask: string; autoFocus?: boolean; onEnter: () => void };

/** One field with its die. */
export function Answer({ id, field, name, ask, autoFocus, onEnter, draft, source, onChange, onRoll, onBringBack }: Props) {
  const [rolls, setRolls] = useState(0);
  const key = `${id}.${field}`, text = draft.answers[id]?.[field] ?? "";
  const from = draft.rolled.includes(text) ? source[key] : undefined;
  const hasMine = draft.mine[key]?.some((mine) => mine !== text);
  function onKeyDown(e: KeyboardEvent) {
    // A new line with Shift, as in most places that send on Enter. Some languages use Enter while a word is being written.
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    // Held down, it would run past the questions that follow.
    if (!e.repeat) onEnter();
  }
  return (
    <div className={s.answer}>
      <div className={s.row}>
        <div className={s.field}><TextField label={name ?? ask} hideLabel={!name} multiline value={text} onChange={(next) => onChange(id, field, next)} autoFocus={autoFocus} onKeyDown={onKeyDown} /></div>
        {/* A new key for each roll, so the die turns again. */}
        <div key={rolls} className={s.die} data-rolled={rolls > 0 || undefined}>
          <IconButton label={name ? t("start.rollFor", { name }) : t("start.roll")} icon={<Dices />} onPress={() => { setRolls(rolls + 1); onRoll(id, field); }} />
        </div>
      </div>
      {(from || hasMine) && (
        <div className={s.under}>
          {from && <small className={s.source}>{t("start.from", { source: from })}</small>}
          {hasMine && <Button kind="quiet" onPress={() => onBringBack(id, field)}><Undo2 aria-hidden />{t("start.bringBack")}</Button>}
        </div>
      )}
    </div>
  );
}
