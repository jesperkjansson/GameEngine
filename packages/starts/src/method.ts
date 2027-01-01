import * as z from "zod/mini";
import { KINDS } from "@gme/core";

/**
 * A method: a well-tried way to build a story, as data. It has questions, and
 * says what each answer becomes. Made by strangers too, so all it can hold is words.
 */

/** What an idea is for. Each table has ideas for every one. */
export const SLOTS = ["place", "trouble", "person", "group", "goal", "obstacle", "setback", "secret", "clue", "find", "step", "doom", "finale", "reward", "turn", "price", "choice", "after"] as const;
export type Slot = (typeof SLOTS)[number];

const key = z.string().check(z.regex(/^[a-zA-Z][a-zA-Z0-9-]{0,39}$/, "must be a short word"));
const words = (most: number) => z.string().check(z.minLength(1), z.maxLength(most));

const examples = z.array(words(80)).check(z.minLength(3), z.maxLength(8));

const schema = z.object({
  id: z.string().check(z.regex(/^[a-z0-9-]{1,40}$/)),
  name: words(40),
  about: words(200),
  /** How long it takes to play. */
  length: words(60),
  questions: z.array(z.object({
    id: key,
    ask: words(120),
    /** Carries the story on, above the question. `{key}` is the name of something from an earlier answer; `without` is for when there is none. */
    lead: z.optional(z.object({ text: words(200), without: words(200) })),
    /** Several answers to one question, and what each field is called. */
    fields: z.optional(z.array(words(40)).check(z.minLength(2), z.maxLength(3))),
    /** Shown below the field. Also what the die gives when no kind of story is chosen. A list for each field, when they ask for different things. */
    examples: z.union([examples, z.array(examples)]),
    /** What the die gives. One for each field, or the same for all. */
    ideas: z.union([z.enum(SLOTS), z.array(z.enum(SLOTS))]),
  })).check(z.minLength(1), z.maxLength(12)),
  chapters: z.array(z.string().check(z.maxLength(80))).check(z.minLength(1), z.maxLength(12)),
  things: z.array(z.object({
    key,
    type: z.enum(["scene", ...KINDS]),
    /** The question whose answer this is. "clues.1" is its second field. */
    from: z.optional(z.string()),
    /** More answers, which become text here. */
    adds: z.optional(z.array(z.string())),
    /** An answer kept as a secret here. */
    secret: z.optional(z.string()),
    /** The method's own title, for when the answer is skipped or too long for one. */
    title: words(60),
    /** `text`: the answer is always text here, and the title always the method's. */
    as: z.optional(z.literal("text")),
    chapter: z.optional(z.number()),
    /** Where it is on the map. A scene is two rows high. */
    col: z.number().check(z.gte(0), z.lte(20)),
    row: z.number().check(z.gte(0), z.lte(20)),
    /** Who and what is named in this scene, openly or in a secret. */
    holds: z.optional(z.array(z.string())),
    secretly: z.optional(z.array(z.string())),
    /** The scenes this one leads to. */
    leads: z.optional(z.array(z.string())),
    /** What is still to decide here, shown beside the text until it's written. */
    asks: z.optional(z.array(words(200)).check(z.maxLength(6))),
  })).check(z.minLength(1), z.maxLength(40)),
});

export type Method = z.infer<typeof schema>;
export type Thing = Method["things"][number];

/** "clues.1" → the question `clues`, its second field. */
export function source(m: Method, from: string): { question: number; field: number } | null {
  const [id, field = "0"] = from.split(".");
  const question = m.questions.findIndex((q) => q.id === id);
  const n = Number(field);
  return question >= 0 && Number.isInteger(n) && n >= 0 && n < (m.questions[question]!.fields?.length ?? 1) ? { question, field: n } : null;
}
/** The examples for one field of a question. */
export const examplesOf = (q: Method["questions"][number], field: number): string[] => (areLists(q.examples) ? q.examples[field]! : q.examples);
const areLists = (x: string[] | string[][]): x is string[][] => Array.isArray(x[0]);

export const MARK = /\{([a-zA-Z][a-zA-Z0-9-]*)\}/g;

/** What doesn't hang together, in words. */
function wrong(m: Method): string | null {
  const things = new Map(m.things.map((t) => [t.key, t]));
  if (things.size < m.things.length) return "two things have the same key";
  if (new Set(m.questions.map((q) => q.id)).size < m.questions.length) return "two questions have the same id";

  const uneven = m.questions.find((q) => Array.isArray(q.ideas) && q.ideas.length !== (q.fields?.length ?? 1));
  if (uneven) return `${uneven.id}: there has to be one kind of idea for each field`;

  const short = m.questions.find((q) => areLists(q.examples) && q.examples.length !== (q.fields?.length ?? 1));
  if (short) return `${short.id}: there have to be examples for each field`;

  const heard = new Set<number>();
  for (const t of m.things) {
    for (const from of [t.from, t.secret, ...(t.adds ?? [])]) {
      if (from === undefined) continue;
      const s = source(m, from);
      if (!s) return `${t.key}: there is no question or field called "${from}"`;
      heard.add(s.question);
    }
    if (t.chapter !== undefined && m.chapters[t.chapter] === undefined) return `${t.key}: there is no chapter ${t.chapter}`;
    for (const to of t.leads ?? []) if (t.type !== "scene" || things.get(to)?.type !== "scene") return `${t.key}: only scenes lead to each other, and "${to}" has to be one`;
    for (const who of [...(t.holds ?? []), ...(t.secretly ?? [])]) {
      if (t.type !== "scene" || !things.has(who) || things.get(who)!.type === "scene") return `${t.key}: a scene can name "${who}" only if it is someone or something`;
    }
  }
  const silent = m.questions.find((_, i) => !heard.has(i));
  if (silent) return `nothing is made of the answer to "${silent.id}"`;

  const first = m.things.find((t) => t.type === "scene");
  if (!first) return "there has to be a scene";
  const reached = new Set([first]);
  for (const t of reached) for (const to of t.leads ?? []) reached.add(things.get(to)!);
  const lost = m.things.find((t) => t.type === "scene" && !reached.has(t));
  if (lost) return `nothing leads to the scene "${lost.key}"`;

  for (const [i, q] of m.questions.entries()) {
    for (const [, name] of (q.lead?.text ?? "").matchAll(MARK)) {
      const from = things.get(name!)?.from, s = from === undefined ? null : source(m, from);
      if (!s || s.question >= i) return `${q.id}: "{${name}}" isn't known from an earlier answer`;
    }
  }
  return null;
}

export function parseMethod(data: unknown): { ok: true; method: Method } | { ok: false; reason: string } {
  const r = schema.safeParse(data);
  if (!r.success) {
    const first = r.error.issues[0]!;
    return { ok: false, reason: `${first.path.join(".")}: ${first.message}` };
  }
  const reason = wrong(r.data);
  return reason ? { ok: false, reason } : { ok: true, method: r.data };
}
