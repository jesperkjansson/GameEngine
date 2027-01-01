import * as z from "zod/mini";

/**
 * What a rule set may be. One description both draws the sheet and holds the
 * rules. The guide is docs/making-rules.md.
 */

/** A sum, as in formula.ts. Parts are named `{id}`, a list's column `{list.column}`. */
export type Formula = string;
export type Value = number | string | number[] | Row[];
export type Values = { [id: string]: Value };
export type Row = { id: string; values: Values };

type Base = { id: string; name: string; hint?: string | undefined; /** Beside the part before, as if they were one. */ joined?: boolean | undefined; wide?: boolean | undefined };
type Words = Record<string, string>;
export type Cell = Base & (
  | { type: "number"; least?: number | undefined; most?: Formula | undefined; start?: number | undefined; signed?: boolean | undefined; words?: Words | undefined }
  | { type: "text"; long?: boolean | undefined }
  /** One is kept as its place, from 0; several as all their places. */
  | { type: "choice"; options: string[]; many?: boolean | undefined }
  | { type: "track"; least?: number | undefined; most: Formula; start?: number | undefined; look?: "boxes" | "line" | undefined; /** A box takes so many ticks to fill. What is counted, and `most`, are ticks. */ each?: number | undefined }
  | { type: "clock"; most: number }
  | { type: "worked"; formula: Formula; signed?: boolean | undefined; words?: Words | undefined }
);
export type List = Base & { type: "list"; parts: Cell[]; start?: Values[] | undefined };
export type RollPart = Base & { type: "roll"; roll: Roll };
export type Part = Cell | List | RollPart;

export type Ask = { id: string; name: string } & (
  | { type: "number"; start?: number | undefined; least?: number | undefined; most?: number | undefined }
  | { type: "choice"; options: { name: string; value: number }[] }
);
export type Pool = { id: string; name?: string | undefined; count: Formula; sides: number | "fate" | Formula; /** Above 0: only so many of the highest count; below: of the lowest. */ keep?: Formula | undefined };
export type Result = { when: Formula; name: string; text?: string | undefined; kind?: "good" | "mixed" | "bad" | undefined };
export type Roll = {
  /** What can be rolled with: each gets a die to press. In the roll's own sums it's `{it}`. */
  with?: string[] | undefined;
  ask?: Ask[] | undefined;
  dice: Pool[];
  total?: Formula | undefined;
  /** The total is a step from 0, and written +2 or −2. */
  signed?: boolean | undefined;
  words?: Words | undefined;
  /** The first that holds is the result. */
  results?: Result[] | undefined;
  /** All that hold are said too. */
  notes?: Result[] | undefined;
};

export type Section = { id: string; title: string; parts: Part[] };
export type Sheet = { id: string; name: string; sections: Section[] };
export type RulesCredit = { what: string; author: string; source: string; licence: string; /** Word for word as the source asks for it. */ notice?: string | undefined; changes?: string | undefined };
export type Rules = { format: "gme-rules"; version: 1; id: string; name: string; about: string; licence: string; credits: RulesCredit[]; sheets: Sheet[] };

export const LIMITS = { sheets: 8, sections: 20, parts: 200, columns: 12, rows: 200, options: 60, name: 60, text: 10_000, number: 1e6, clock: 24, dice: 50, sides: 1000, credits: 100 } as const;

const text = (most: number) => z.string().check(z.maxLength(most));
const filled = (most: number) => text(most).check(z.refine((s) => s.trim() !== ""));
/** Ids are names in plain objects, so none may be one that every object has. */
const id = z.string().check(z.regex(/^[a-z][a-z0-9-]{0,39}$/i), z.refine((s) => !(s in {})));
const name = text(LIMITS.name);
const number = z.number().check(z.gte(-LIMITS.number), z.lte(LIMITS.number));
const whole = number.check(z.int());
const formula = text(20_000);
const words = z.record(z.string().check(z.regex(/^-?\d{1,7}$/)), name);
const list = <T extends z.ZodMiniType>(of: T, most: number, least = 0) => z.array(of).check(z.minLength(least), z.maxLength(most));

const row = z.object({ id: z.string().check(z.minLength(1), z.maxLength(100)), get values(): z.ZodMiniType<Values> { return values; } });
export const valueSchema: z.ZodMiniType<Value> = z.union([number, text(LIMITS.text), list(number, LIMITS.options), list(row, LIMITS.rows)]);
const values: z.ZodMiniType<Values> = z.record(id, valueSchema);

const base = { id, name, hint: z.optional(text(300)), joined: z.optional(z.boolean()), wide: z.optional(z.boolean()) };
const cells = [
  z.object({ ...base, type: z.literal("number"), least: z.optional(number), most: z.optional(formula), start: z.optional(number), signed: z.optional(z.boolean()), words: z.optional(words) }),
  z.object({ ...base, type: z.literal("text"), long: z.optional(z.boolean()) }),
  z.object({ ...base, type: z.literal("choice"), options: list(name, LIMITS.options, 1), many: z.optional(z.boolean()) }),
  z.object({ ...base, type: z.literal("track"), least: z.optional(whole), most: formula, start: z.optional(whole), look: z.optional(z.enum(["boxes", "line"])), each: z.optional(whole.check(z.gte(2), z.lte(12))) }),
  z.object({ ...base, type: z.literal("clock"), most: whole.check(z.gte(1), z.lte(LIMITS.clock)) }),
  z.object({ ...base, type: z.literal("worked"), formula, signed: z.optional(z.boolean()), words: z.optional(words) }),
] as const;

const asked = { id, name };
const results = z.optional(list(z.object({ when: formula, name, text: z.optional(text(300)), kind: z.optional(z.enum(["good", "mixed", "bad"])) }), 20));
const roll = z.object({
  with: z.optional(list(z.string().check(z.maxLength(81)), LIMITS.parts)),
  ask: z.optional(list(z.discriminatedUnion("type", [
    z.object({ ...asked, type: z.literal("number"), start: z.optional(number), least: z.optional(number), most: z.optional(number) }),
    z.object({ ...asked, type: z.literal("choice"), options: list(z.object({ name, value: number }), LIMITS.options, 1) }),
  ]), 8)),
  dice: list(z.object({ id, name: z.optional(name), count: formula, sides: z.union([whole.check(z.gte(1), z.lte(LIMITS.sides)), formula]), keep: z.optional(formula) }), 6, 1),
  total: z.optional(formula),
  signed: z.optional(z.boolean()),
  words: z.optional(words),
  results,
  notes: results,
});

const part = z.discriminatedUnion("type", [
  ...cells,
  z.object({ ...base, type: z.literal("list"), parts: list(z.discriminatedUnion("type", cells), LIMITS.columns), start: z.optional(list(values, 20)) }),
  z.object({ ...base, type: z.literal("roll"), roll }),
]);
const sheet = z
  .object({ id, name, sections: list(z.object({ id, title: name, parts: z.array(part) }), LIMITS.sections) })
  .check(z.refine((s) => s.sections.reduce((n, x) => n + x.parts.length, 0) <= LIMITS.parts));

export const rulesSchema: z.ZodMiniType<Rules> = z.object({
  format: z.literal("gme-rules"),
  version: z.literal(1),
  id,
  name: filled(LIMITS.name),
  about: text(600),
  licence: filled(5000), // each of its credits' licences
  credits: list(z.object({ what: filled(200), author: filled(600), source: filled(300), licence: filled(200), notice: z.optional(text(2000)), changes: z.optional(text(1000)) }), LIMITS.credits, 1),
  sheets: list(sheet, LIMITS.sheets, 1),
});

export type ReadRules = { ok: true; rules: Rules } | { ok: false; reason: "not-rules" | "newer" | "broken" };

export function readRules(data: unknown): ReadRules {
  if (typeof data !== "object" || data === null || (data as { format?: unknown }).format !== "gme-rules") return { ok: false, reason: "not-rules" };
  const version = (data as { version?: unknown }).version;
  if (typeof version === "number" && version > 1) return { ok: false, reason: "newer" };
  try {
    const result = rulesSchema.safeParse(data);
    return result.success ? { ok: true, rules: result.data } : { ok: false, reason: "broken" };
  } catch {
    return { ok: false, reason: "broken" }; // nested past what the reader can follow
  }
}

/** Here, and not with the rest about sheets, so that a campaign can be read without the formulas. */
export const rowsOf = (values: Values, id: string): Row[] => {
  const v = Object.hasOwn(values, id) ? values[id] : undefined;
  return Array.isArray(v) ? v.filter((r): r is Row => typeof r === "object") : [];
};
export const partsOf = (s: Sheet): Part[] => s.sections.flatMap((section) => section.parts);
