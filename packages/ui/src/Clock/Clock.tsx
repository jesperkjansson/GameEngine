"use client";
import { useId } from "react";
import { cx } from "../cx";
import field from "../TextField/TextField.module.css";
import { pressed, slide, type Say } from "../Track/slide";
import s from "./Clock.module.css";

export type ClockProps = { label: string; hideLabel?: boolean; lined?: boolean; value: number; most: number; onChange: (value: number) => void; /** The value as it's read aloud: "2 of 6". */ say: Say };

const at = (part: number) => `${(20 + 18 * Math.sin(part * 2 * Math.PI)).toFixed(2)} ${(20 - 18 * Math.cos(part * 2 * Math.PI)).toFixed(2)}`;
/** A slice from `i` to the next, out of `n`. One slice alone is drawn as two halves, as an arc can't go all the way round. */
const slice = (i: number, n: number) => (n === 1 ? `M${at(0)}A18 18 0 0 1 ${at(0.5)}A18 18 0 0 1 ${at(0)}Z` : `M20 20L${at(i / n)}A18 18 0 0 1 ${at((i + 1) / n)}Z`);

export function Clock({ label, hideLabel, lined, value, most, onChange, say }: ClockProps) {
  const id = useId();
  return (
    <div className={cx(field.root, lined && field.lined)}>
      {!hideLabel && <span id={id} className={field.label}>{label}</span>}
      <div {...slide({ value, most, onChange, say })} {...(hideLabel ? { "aria-label": label } : { "aria-labelledby": id })} className={s.clock}>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          {Array.from({ length: most }, (_, i) => <path key={i} d={slice(i, most)} data-filled={i < value || undefined} className={s.part} onClick={() => onChange(pressed(i + 1, value))} />)}
        </svg>
      </div>
    </div>
  );
}
