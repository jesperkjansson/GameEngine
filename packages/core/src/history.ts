import type { Campaign } from "./campaign";

/** Undo and redo. Campaigns share what didn't change, so a hundred of them weigh little. */
export type History = { past: Campaign[]; now: Campaign; future: Campaign[]; step: { merge: string; began: number } | null };

const MOST = 100;
/** Writing in one place for up to this long is one step. */
const ONE_STEP_MS = 1000;

export const startHistory = (now: Campaign): History => ({ past: [], now, future: [], step: null });

/** `merge` names where the change was made; quick changes in the same place are one step. */
export function record(h: History, next: Campaign, merge?: string): History {
  if (next === h.now) return h;
  const time = Date.now();
  if (merge && h.step?.merge === merge && time - h.step.began < ONE_STEP_MS) return { ...h, now: next, future: [] };
  return { past: [...h.past, h.now].slice(-MOST), now: next, future: [], step: merge ? { merge, began: time } : null };
}

export function undo(h: History): History {
  const before = h.past.at(-1);
  return before ? { past: h.past.slice(0, -1), now: before, future: [h.now, ...h.future], step: null } : h;
}

export function redo(h: History): History {
  const [next, ...future] = h.future;
  return next ? { past: [...h.past, h.now], now: next, future, step: null } : h;
}
