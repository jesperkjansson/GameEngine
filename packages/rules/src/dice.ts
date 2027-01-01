import { work, type Got, type Why } from "./formula";
import { LIMITS, type Result, type Roll, type Row } from "./format";
import { readFormula, type Shown } from "./sheet";

export type Scope = {
  shown: Shown;
  /** What is rolled with, and the row it's in. */
  it?: string | undefined;
  row?: Row | undefined;
  /** The answers to what the roll asks. Nothing filled in is null. */
  asked: Record<string, number | null>;
};
export type Die = { value: number; kept: boolean };
export type Thrown =
  | { ok: true; pools: { id: string; name: string; sides: number | "fate"; dice: Die[] }[]; total: number | null; word: string | null; result: Result | null; notes: Result[] }
  /** "dice": more dice than we have, or a die with no such number of sides. */
  | { ok: false; why: Why | "unreadable" | "dice" };

/** A whole number from 0, below `n`, each as likely: the last few draws that would favour the low ones are drawn again. */
export function fairly(n: number): number {
  const all = 2 ** 32, fair = all - (all % n), draw = new Uint32Array(1);
  do crypto.getRandomValues(draw); while (draw[0]! >= fair);
  return draw[0]! % n;
}

class Cannot extends Error {
  constructor(readonly why: Exclude<Thrown, { ok: true }>["why"]) { super(why); }
}

export function throwDice(roll: Roll, scope: Scope, random: (n: number) => number = fairly): Thrown {
  const own = new Map<string, Got>(Object.entries(scope.asked));
  if (scope.it) own.set("it", scope.shown.get(scope.it, scope.row));
  const get = (id: string): Got => (own.has(id) ? own.get(id)! : scope.shown.get(id, scope.row));
  const sum = (formula: string): number => {
    const read = readFormula(formula);
    if (!read.ok) throw new Cannot("unreadable");
    const done = work(read.tree, get);
    if (!done.ok) throw new Cannot(done.why);
    return done.value;
  };
  const whole = (n: number, least: number, most: number) => {
    if (!Number.isInteger(n) || n < least || n > most) throw new Cannot("dice");
    return n;
  };
  const holds = (r: Result): boolean => {
    try {
      return sum(r.when) !== 0;
    } catch (e) {
      if (e instanceof Cannot) return false;
      throw e;
    }
  };

  try {
    // All are counted before any is thrown, so one pool never depends on another.
    const pools = roll.dice
      .map((die) => ({
        die, count: whole(sum(die.count), 0, LIMITS.dice),
        sides: typeof die.sides === "number" || die.sides === "fate" ? (die.sides as number | "fate") : whole(sum(die.sides), 1, LIMITS.sides),
        keep: die.keep === undefined ? 0 : whole(sum(die.keep), -LIMITS.dice, LIMITS.dice),
      }))
      .map(({ die, count, sides, keep }) => {
        const values = Array.from({ length: count }, () => (sides === "fate" ? random(3) - 1 : random(sides) + 1));
        const order = values.map((_, i) => i).sort((a, b) => values[b]! - values[a]!);
        const kept = new Set(keep === 0 ? order : keep > 0 ? order.slice(0, keep) : order.slice(keep));
        own.set(die.id, values.filter((_, i) => kept.has(i)));
        return { id: die.id, name: die.name ?? "", sides, dice: values.map((value, i) => ({ value, kept: kept.has(i) })) };
      });
    const total = roll.total === undefined ? null : sum(roll.total);
    own.set("total", total);
    return {
      ok: true, pools, total,
      word: total === null ? null : wordFor(roll.words, total),
      result: roll.results?.find(holds) ?? null,
      notes: roll.notes?.filter(holds) ?? [],
    };
  } catch (e) {
    if (e instanceof Cannot) return { ok: false, why: e.why };
    throw e;
  }
}

/** A value's own word, such as "Good" for 3. */
export const wordFor = (words: Record<string, string> | undefined, n: number): string | null => (words && Object.hasOwn(words, String(n)) ? words[String(n)]! : null);
