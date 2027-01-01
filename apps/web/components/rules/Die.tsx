import { cx } from "@gme/ui";
import s from "./Roll.module.css";

/** One die, as it fell. The plus and minus of Fate dice are our own drawing. */
export function Die({ sides, value, kept, nth }: { sides: number | "fate"; value: number; kept: boolean; nth: number }) {
  return (
    <span className={cx(s.die, !kept && s.away)} style={{ animationDelay: `calc(var(--gme-time) * ${Math.min(nth, 8) / 4})` }}>
      {sides !== "fate" ? value : <svg viewBox="0 0 12 12">{value !== 0 && <path d={value > 0 ? "M2 6h8M6 2v8" : "M2 6h8"} />}</svg>}
    </span>
  );
}
