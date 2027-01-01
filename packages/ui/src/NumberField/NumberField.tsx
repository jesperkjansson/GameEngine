"use client";
import { useId, useState, type KeyboardEvent } from "react";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import field from "../TextField/TextField.module.css";
import { Step } from "./Step";
import s from "./NumberField.module.css";

export type NumberFieldProps = {
  label: string;
  hideLabel?: boolean;
  /** The name and the value at each end of a line, without a frame: for many under each other. */
  lined?: boolean;
  value: number;
  onChange: (value: number) => void;
  least?: number;
  most?: number;
  /** Shows +2 and −2. */
  signed?: boolean;
  /** What the value is called, such as "Good". */
  word?: string | null;
  /** Shown after the number, such as "/ 20". */
  after?: string;
};

const shown = (n: number, signed?: boolean) => `${n < 0 ? "−" : signed && n > 0 ? "+" : ""}${Math.abs(n)}`;
/** 1.1 less 1 is 0.1, not 0.10000000000000009. */
const round = (n: number) => Number(n.toFixed(6));
/** Written with a real minus or a hyphen, a comma or a point. */
function written(text: string): number | null {
  const plain = text.trim().replace(/^[−–]/, "-").replace(",", ".");
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : null;
}

/** A number to write, or to change one at a time with the buttons or the up and down keys. */
export function NumberField({ label, hideLabel, lined, value, onChange, least = -Infinity, most = Infinity, signed, word, after }: NumberFieldProps) {
  const id = useId();
  // What is being written, until it's left. `at` is the value it belongs to: changed from elsewhere, it no longer counts.
  const [draft, setDraft] = useState<{ text: string; at: number } | null>(null);
  const text = draft?.at === value ? draft.text : shown(value, signed);

  function set(n: number) {
    if (n !== value) onChange(n);
  }
  function write(next: string) {
    const n = written(next), fits = n !== null && n >= least && n <= most;
    setDraft({ text: next, at: fits ? n : value });
    if (fits) set(n);
  }
  function leave() {
    const n = draft && written(text);
    setDraft(null);
    if (n != null) set(Math.max(least, Math.min(most, n)));
  }
  function step(by: number) {
    setDraft(null);
    set(Math.max(least, Math.min(most, round(value + by))));
  }
  function keys(e: KeyboardEvent) {
    const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (e.key === "Enter") leave();
    if (e.key === "Escape") setDraft(null);
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    step(by);
  }
  return (
    <div className={cx(field.root, lined ? field.lined : s.root)}>
      {!hideLabel && <label htmlFor={id} className={field.label}>{label}</label>}
      <span className={cx(s.line, lined && s.lined)}>
        <span className={cx(!lined && frame, !lined && field.field, s.box)}>
          <Step by={-1} isOff={value <= least} onStep={step} />
          <input
            id={id}
            role="spinbutton"
            aria-label={hideLabel ? label : undefined}
            aria-valuenow={value}
            aria-valuemin={Number.isFinite(least) ? least : undefined}
            aria-valuemax={Number.isFinite(most) ? most : undefined}
            aria-valuetext={word ? `${shown(value, signed)}, ${word}` : undefined}
            // A phone's number keys have no minus.
            inputMode={least < 0 ? "text" : "decimal"}
            autoComplete="off"
            className={s.input}
            value={text}
            onChange={(e) => write(e.target.value)}
            onFocus={(e) => e.target.select()}
            onBlur={leave}
            onKeyDown={keys}
          />
          <Step by={1} isOff={value >= most} onStep={step} />
        </span>
        {after && <span className={s.after}>{after}</span>}
        {word && <span className={s.after}>{word}</span>}
      </span>
    </div>
  );
}
