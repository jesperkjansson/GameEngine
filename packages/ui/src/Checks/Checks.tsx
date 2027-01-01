"use client";
import { useId } from "react";
import field from "../TextField/TextField.module.css";
import s from "./Checks.module.css";

export type ChecksProps = { label: string; hideLabel?: boolean; options: string[]; /** Their places among the options, in order. */ chosen: number[]; onChange: (chosen: number[]) => void };

export function Checks({ label, hideLabel, options, chosen, onChange }: ChecksProps) {
  const id = useId();
  const turn = (i: number) => onChange(chosen.includes(i) ? chosen.filter((n) => n !== i) : [...chosen, i].sort((a, b) => a - b));
  return (
    <div role="group" {...(hideLabel ? { "aria-label": label } : { "aria-labelledby": id })} className={field.root}>
      {!hideLabel && <span id={id} className={field.label}>{label}</span>}
      <div className={s.options}>
        {options.map((option, i) => (
          <label key={i} className={s.option}>
            <input type="checkbox" checked={chosen.includes(i)} onChange={() => turn(i)} className={s.box} />
            <span className={s.word}>{option}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
