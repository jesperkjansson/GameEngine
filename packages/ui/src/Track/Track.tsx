"use client";
import { useId, type CSSProperties } from "react";
import { cx } from "../cx";
import field from "../TextField/TextField.module.css";
import { NumberField } from "../NumberField/NumberField";
import { Step } from "../NumberField/Step";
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
  /** So many ticks fill a box. The value is in ticks; the buttons change it by one, a press on a box fills or empties it. */
  each?: number;
  /** The value as it's read aloud: "3 of 5". */
  say: Say;
};
const MOST_BOXES = 20;

export function Track({ label, hideLabel, lined, value, least = 0, most, onChange, look = "boxes", each = 1, say }: TrackProps) {
  const id = useId(), boxes = Math.ceil(most / each), change = (n: number) => onChange(Math.max(least, Math.min(most, n)));
  if (look === "line" || least < 0 || boxes > MOST_BOXES) {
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
  const row = (
    <div {...slide({ value, least, most, onChange, say })} {...(hideLabel ? { "aria-label": label } : { "aria-labelledby": id })} className={s.boxes}>
      {Array.from({ length: boxes }, (_, i) => {
        const ticks = Math.max(0, Math.min(each, value - i * each)), press = () => change(pressed(i + 1, value / each) * each);
        return <span key={i} data-box="" data-filled={ticks === each || undefined} data-ticks={each > 1 && ticks > 0 ? ticks : undefined} style={each > 1 ? { "--part": ticks / each } as CSSProperties : undefined} className={s.box} onClick={press} />;
      })}
    </div>
  );
  return (
    <div className={cx(field.root, lined && field.lined)}>
      {!hideLabel && <span id={id} className={field.label}>{label}</span>}
      {each === 1 ? row : <span className={s.ticked}><Step by={-1} isOff={value <= least} onStep={(by) => change(value + by)} />{row}<Step by={1} isOff={value >= most} onStep={(by) => change(value + by)} /></span>}
    </div>
  );
}
