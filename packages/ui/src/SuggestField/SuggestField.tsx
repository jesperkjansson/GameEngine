"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import field from "../TextField/TextField.module.css";
import s from "./SuggestField.module.css";

export type Suggested = { text: string; /** What it is, beside it. */ note?: string };
export type SuggestFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** What could be meant by what stands before the cursor, and where that begins. */
  suggest: (before: string) => { from: number; options: Suggested[] };
  /** Not said while something is offered. */
  error?: string | undefined;
  hint?: string | undefined;
  onLeave?: () => void;
};

/** Text that is partly made of known names, which are offered while it's written. */
export function SuggestField({ label, value, onChange, suggest, error, hint, onLeave }: SuggestFieldProps) {
  const id = useId(), input = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null);
  // The offer belongs to the text it was made for. `at` is the one that's pointed at, −1 for none.
  const [offer, setOffer] = useState<{ from: number; to: number; options: Suggested[]; at: number } | null>(null);
  /** Where the cursor goes once the taken name stands there. */
  const cursor = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (cursor.current === null) return;
    input.current!.setSelectionRange(cursor.current, cursor.current);
    cursor.current = null;
  });
  useEffect(() => void list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }), [offer]);

  function write(text: string, to: number) {
    const { from, options } = suggest(text.slice(0, to));
    setOffer(options.length ? { from, to, options, at: -1 } : null);
    onChange(text);
  }
  function take({ text }: Suggested) {
    const { from, to } = offer!;
    cursor.current = from + text.length;
    setOffer(null);
    onChange(value.slice(0, from) + text + value.slice(to));
    input.current!.focus();
  }
  function keys(e: KeyboardEvent) {
    if (!offer) return;
    const { at, options } = offer, by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (by) setOffer({ ...offer, at: at < 0 ? (by > 0 ? 0 : options.length - 1) : (at + by + options.length) % options.length });
    else if (e.key === "Escape") setOffer(null);
    else if (e.key === "Enter" && at >= 0) take(options[at]!);
    else {
      // The cursor is on its way somewhere else.
      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) setOffer(null);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  }
  // Half a name isn't a mistake while the rest of it is offered.
  const wrong = offer ? undefined : error;
  return (
    <div className={cx(field.root, s.root)}>
      <label htmlFor={id} className={field.label}>{label}</label>
      <span className={cx(frame, field.box, field.field)}>
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={!!offer}
          aria-controls={offer ? `${id}list` : undefined}
          aria-activedescendant={offer && offer.at >= 0 ? `${id}${offer.at}` : undefined}
          aria-invalid={!!wrong}
          aria-describedby={`${id}say`}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className={field.input}
          value={value}
          onChange={(e) => write(e.target.value, e.target.selectionStart ?? e.target.value.length)}
          onKeyDown={keys}
          onBlur={() => { setOffer(null); onLeave?.(); }}
        />
      </span>
      {offer && (
        <ul ref={list} id={`${id}list`} role="listbox" aria-label={label} className={cx(frame, s.list)}>
          {offer.options.map((o, i) => (
            // Pressing must not take focus from the field.
            <li key={o.text} id={`${id}${i}`} role="option" aria-selected={i === offer.at} className={s.option} onPointerDown={(e) => e.preventDefault()} onClick={() => take(o)}>
              <span>{o.text}</span>{o.note && <span className={s.note}>{o.note}</span>}
            </li>
          ))}
        </ul>
      )}
      <span id={`${id}say`} role="status" className={cx(s.say, wrong && field.error)}>{wrong || (!error && hint)}</span>
    </div>
  );
}
