import type { HTMLAttributes } from "react";

export type Say = (value: number, most: number) => string;
/** A row of things to fill, as a slider for the keyboard and for those who listen. */
export function slide({ value, least = 0, most, onChange, say }: { value: number; least?: number; most: number; onChange: (n: number) => void; say: Say }): HTMLAttributes<HTMLElement> {
  const set = (n: number) => { const next = Math.max(least, Math.min(most, n)); if (next !== value) onChange(next); };
  return {
    role: "slider", tabIndex: 0, "aria-valuenow": value, "aria-valuemin": least, "aria-valuemax": most, "aria-valuetext": say(value, most),
    onKeyDown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const to = { ArrowRight: value + 1, ArrowUp: value + 1, ArrowLeft: value - 1, ArrowDown: value - 1, Home: least, End: most }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      set(to);
    },
  };
}
/** Pressing one fills up to it; pressing the last that's filled empties it. */
export const pressed = (nth: number, value: number) => (nth === value ? nth - 1 : nth);
