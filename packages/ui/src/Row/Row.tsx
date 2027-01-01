"use client";
import type { ReactNode } from "react";
import { Button as AriaButton } from "react-aria-components/Button";
import s from "./Row.module.css";

export type RowProps = {
  title: string;
  note?: string;
  onPress?: () => void;
  /** The one that is open beside the list. */
  selected?: boolean;
  /** Buttons at the end of the row, for what else can be done with it. */
  actions?: ReactNode;
};

export function Row({ title, note, onPress, selected, actions }: RowProps) {
  const inside = (
    <>
      <span className={s.title}>{title}</span>
      {note && <span className={s.note}>{note}</span>}
    </>
  );
  return (
    <div className={s.row} data-selected={selected || undefined}>
      {onPress ? (
        <AriaButton onPress={onPress} className={s.press!} aria-current={selected || undefined}>{inside}</AriaButton>
      ) : (
        <div className={s.still}>{inside}</div>
      )}
      {actions && <div className={s.actions}>{actions}</div>}
    </div>
  );
}
