"use client";
import { useId } from "react";
import { cx } from "../cx";
import field from "../TextField/TextField.module.css";
import { NumberField } from "../NumberField/NumberField";
import { pressed, slide, type Say } from "./slide";
import s from "./Track.module.css";

export type TrackProps = {
  label: string;
  hideLabel?: boolean;
  /** The name and the value at each end of a line, without a frame: for many under each other. */
  lined?: boolean;
  value: number;
  least?: number;
  most: number;
  onChange: (value: number) => void;
  /** `line`: from minus to plus, with a mark at the value. */
  look?: "boxes" | "line";
  /** The value as it's read aloud: "3 of 5". */
  say: Say;
};
const MOST_BOXES = 20;

export function Track({ label, hideLabel, lined, value, least = 0, most, onChange, look = "boxes", say }: TrackProps) {
  const id = useId();
  if (look === "line" || least < 0 || most > MOST_BOXES) {
    const part = most > least ? (value - least) / (most - least) : 0, none = most > least ? Math.max(0, -least / (most - least)) : 0;
    return (
      <div className={cx(field.root, lined ? s.longLined : s.long)}>
        <NumberField label={label} {...(hideLabel && { hideLabel })} {...(lined && { lined })} value={value} least={least} most={most} signed={look === "line"} {...(look !== "line" && { after: `/ ${most}` })} onChange={onChange} />
        <span aria-hidden="true" className={s.rail}>
          <span className={s.filled} style={{ left: `${Math.min(part, none) * 100}%`, width: `${Math.abs(part - none) * 100}%` }} />
          <span className={s.mark} style={{ left: `${part * 100}%` }} />
        </span>
      </div>
    );
  }
  return (
    <div className={cx(field.root, lined && field.lined)}>
      {!hideLabel && <span id={id} className={field.label}>{label}</span>}
      <div {...slide({ value, least, most, onChange, say })} {...(hideLabel ? { "aria-label": label } : { "aria-labelledby": id })} className={s.boxes}>
        {Array.from({ length: most }, (_, i) => (
          <span key={i} data-box="" data-filled={i < value || undefined} className={s.box} onClick={() => onChange(pressed(i + 1, value))} />
        ))}
      </div>
    </div>
  );
}
