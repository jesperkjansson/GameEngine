import * as z from "zod/mini";
import type { Credit } from "@gme/styles";
import { SLOTS, examplesOf, type Method, type Slot } from "./method";
import type { Answers } from "./story";

/** Ideas for one kind of story: lists of words, and the patterns that put them together. */
export type TableCredit = Credit & {
  /** The words its author asks for. */
  notice?: string;
  changes?: string;
  /** Written for the engine, so the die doesn't name anyone. */
  own?: boolean;
};
export type Table = {
  id: string;
  credits: TableCredit[];
  lists: Record<string, { credit: number; items: string[] }>;
  /** `"{name}, {a} {role}"`: each word in braces is a list, and `{a}` is a or an. */
  ideas: Record<Slot, string[]>;
};

/** What a story can be about, and the look that goes with it. */
export const KINDS_OF_STORY = [
  { id: "fantasy", style: "map" },
  { id: "space", style: "star" },
  { id: "mystery", style: "case" },
  { id: "horror", style: "vigil" },
  { id: "other", style: "paper" },
] as const;

const FILES: Record<string, () => Promise<{ default: unknown }>> = {
  fantasy: () => import("./tables/fantasy.json"),
  space: () => import("./tables/space.json"),
  mystery: () => import("./tables/mystery.json"),
  horror: () => import("./tables/horror.json"),
};
/** Nothing for a kind without ideas of its own: the die then uses the examples. */
export const loadTable = async (kind: string): Promise<Table | null> => (Object.hasOwn(FILES, kind) ? ((await FILES[kind]!()).default as Table) : null);

const WORD = /\{(\w+)\}/g;
const text = z.string().check(z.minLength(1), z.maxLength(200));
const schema = z.object({
  id: z.string().check(z.regex(/^[a-z0-9-]{1,40}$/)),
  credits: z.array(z.object({
    what: text, author: text, licence: text, source: z.string().check(z.regex(/^https:\/\//)),
    notice: z.optional(z.string().check(z.maxLength(600))), changes: z.optional(text), own: z.optional(z.boolean()),
  })).check(z.minLength(1)),
  lists: z.record(z.string(), z.object({ credit: z.number(), items: z.array(text).check(z.minLength(1)) })),
  ideas: z.record(z.enum(SLOTS), z.array(text).check(z.minLength(1))),
});
export function parseTable(data: unknown): { ok: true; table: Table } | { ok: false; reason: string } {
  const r = schema.safeParse(data);
  if (!r.success) return { ok: false, reason: `${r.error.issues[0]!.path.join(".")}: ${r.error.issues[0]!.message}` };
  const { credits, lists, ideas } = r.data;
  for (const [name, list] of Object.entries(lists)) if (!credits[list.credit]) return { ok: false, reason: `${name}: nothing says where this list is from` };
  for (const [, word] of Object.values(ideas).flat().join(" ").matchAll(WORD)) if (word !== "a" && !Object.hasOwn(lists, word!)) return { ok: false, reason: `there is no list called "${word}"` };
  return { ok: true, table: r.data as Table };
}

type Random = () => number;
const dice: Random = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32;
const pick = <T>(from: readonly T[], random: Random): T => from[Math.floor(random() * from.length)]!;

/** By sound: an honest man, a one-eyed man, a useful man. */
const article = (next: string) => (/^(hon|hour|heir)|^(?!one|uni[^nm]|us[eu]|eu)[aeiou]/i.test(next) ? "an" : "a");

export type Roll = { text: string; from?: string };
const firstWord = (s: string) => s.split(/[\s,]/, 1)[0];

/** An idea that isn't one of `not`, as long as there is another. If not, it still isn't the last of them: the one that is there now. */
export function roll(slot: Slot, table: Table | null, examples: readonly string[], not: readonly string[] = [], random: Random = dice): Roll {
  const seen = (s: string) => not.includes(s) || (slot === "person" && not.some((n) => firstWord(n) === firstWord(s)));
  if (!table) {
    const fresh = examples.filter((e) => !not.includes(e));
    return { text: pick(fresh.length ? fresh : examples.filter((e) => e !== not.at(-1)), random) };
  }
  let made: Roll = { text: "" };
  for (let i = 0; i < 20 && (!made.text || seen(made.text)); i++) {
    const from = new Set<string>();
    const filled = pick(table.ideas[slot], random).replace(WORD, (mark, name: string) => {
      if (name === "a") return mark;
      const list = table.lists[name]!, credit = table.credits[list.credit]!;
      if (!credit.own) from.add(`${credit.what}, ${credit.author}`);
      return pick(list.items, random);
    });
    const said = filled.replace(/\{a\} (?=(\S+))/g, (_, next: string) => `${article(next)} `);
    made = { text: said[0]!.toUpperCase() + said.slice(1), ...(from.size && { from: [...from].join("; ") }) };
  }
  return made;
}

/** What the die gives for one field of a question. */
export const slotOf = (q: Method["questions"][number], field: number): Slot => (Array.isArray(q.ideas) ? q.ideas[field]! : q.ideas);

/** A whole story by dice. */
export function rollAll(m: Method, table: Table | null, random: Random = dice): { answers: Answers; from: string[] } {
  const given: string[] = [], from = new Set<string>();
  const answers = Object.fromEntries(m.questions.map((q) => [q.id, (q.fields ?? [""]).map((_, i) => {
    const r = roll(slotOf(q, i), table, examplesOf(q, i), given, random);
    given.push(r.text);
    if (r.from) from.add(r.from);
    return r.text;
  })]));
  return { answers, from: [...from] };
}
