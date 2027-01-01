"use client";
import { useId } from "react";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import field from "../TextField/TextField.module.css";
import s from "./Select.module.css";

export type SelectProps = {
  label: string;
  hideLabel?: boolean;
  /** The name and the value at each end of a line, without a frame: for many under each other. */
  lined?: boolean;
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
};

/** The browser's own list: a phone shows it its own way, and long lists can be typed in. */
export function Select({ label, hideLabel, lined, value, options, onChange }: SelectProps) {
  const id = useId();
  return (
    <div className={cx(field.root, lined && field.lined)}>
      {!hideLabel && <label htmlFor={id} className={field.label}>{label}</label>}
      <span className={cx(!lined && frame, field.box, !lined && field.field, s.box, lined && s.lined)}>
        <select id={id} aria-label={hideLabel ? label : undefined} className={cx(field.input, s.select)} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <svg viewBox="0 0 12 12" aria-hidden="true" className={s.arrow}><path d="M2 4l4 4 4-4" /></svg>
      </span>
    </div>
  );
}
