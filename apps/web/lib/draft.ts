import { METHODS, type Answers } from "@gme/starts";

/** A story that is still being made. Kept on the computer, so closing the page loses nothing. */
export type Draft = {
  method: string;
  /** What the story is about, and so which ideas the die has. Empty until it's chosen. */
  kind: string;
  styleId: string;
  answers: Answers;
  /** What the die has given. Anything else in an answer was written by hand. */
  rolled: string[];
  /** What was written by hand before the die took its place, by "clues.1". The latest last. */
  mine: Record<string, string[]>;
  /** What the campaign is to be called. */
  name: string;
};

/** Whether someone wrote this, or the die gave it. */
export const isOwn = (d: Draft, text: string) => !!text.trim() && !d.rolled.includes(text);

const KEY = "gme-start";
const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const areWords = (x: unknown): x is string[] => Array.isArray(x) && x.every((w) => typeof w === "string");

export function readDraft(): Draft | null {
  try {
    const d: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!isRecord(d) || !METHODS.some((m) => m.id === d["method"]) || typeof d["kind"] !== "string" || typeof d["styleId"] !== "string") return null;
    if (!isRecord(d["answers"]) || !Object.values(d["answers"]).every(areWords)) return null;
    if (!areWords(d["rolled"]) || !isRecord(d["mine"]) || !Object.values(d["mine"]).every(areWords) || typeof d["name"] !== "string") return null;
    return d as Draft;
  } catch {
    return null;
  }
}
export function keepDraft(d: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // Full or not allowed. It's still here for as long as the page is open.
  }
}
export function dropDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Not allowed: then there is nothing there either.
  }
}
