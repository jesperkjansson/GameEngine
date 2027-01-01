"use client";
import { useId } from "react";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import field from "../TextField/TextField.module.css";
import s from "./Select.module.css";

export type SelectProps = {
  label: string;
  hideLabel?: boolean;
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
};

/** The browser's own list: a phone shows it its own way, and long lists can be typed in. */
export function Select({ label, hideLabel, value, options, onChange }: SelectProps) {
  const id = useId();
  return (
    <div className={field.root}>
      {!hideLabel && <label htmlFor={id} className={field.label}>{label}</label>}
      <span className={cx(frame, field.box, field.field, s.box)}>
        <select id={id} aria-label={hideLabel ? label : undefined} className={cx(field.input, s.select)} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <svg viewBox="0 0 12 12" aria-hidden="true" className={s.arrow}><path d="M2 4l4 4 4-4" /></svg>
      </span>
    </div>
  );
}
