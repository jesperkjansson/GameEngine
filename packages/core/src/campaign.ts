import * as z from "zod/mini";
import { LIMITS, rulesSchema, type Row, type Rules, type Value, type Values } from "@gme/rules/format";

/** What a campaign is: one plain object, kept as it is in the browser and in files. */

export type Id = string;

export const KINDS = ["hero", "person", "place", "item", "group", "clue", "handout"] as const;
export type Kind = (typeof KINDS)[number];

/** A piece of text in the editor's own form (Tiptap's JSON). */
export type Node = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: Node[];
};
export type Doc = { type: "doc"; content: Node[] };

/** `asks`: what is still to decide here, for the game master to answer. Not a part of the text. */
type Asks = { asks?: string[] | undefined };
export type Scene = { id: Id; title: string; summary: string; body: Doc; at: { x: number; y: number } } & Asks;
/** By rule set: which of its sheets someone has (null: taken away), and what is filled in, by sheet. */
export type Sheets = Record<string, { sheet: string | null; values: Record<string, Values> }>;
/** A hero is a player's character. Anyone else is the game master's. */
export type Entity = { id: Id; kind: Kind; name: string; note: string; body: Doc; sheets?: Sheets | undefined } & Asks;
/** An arrow between two scenes; `when` says what makes the players go that way. */
export type Link = { id: Id; from: Id; to: Id; when: string };
export type Chapter = { id: Id; title: string; sceneIds: Id[] };
export type Idea = { id: Id; text: string };

export type Campaign = {
  format: "gme-campaign";
  version: 2;
  id: Id;
  name: string;
  styleId: string;
  rulesId: string | null;
  /** The campaign's own copy of each rule set it has used. */
  rules?: Record<string, Rules> | undefined;
  updatedAt: number;
  chapters: Chapter[];
  scenes: Record<Id, Scene>;
  entities: Record<Id, Entity>;
  links: Link[];
  ideas: Idea[];
  /** Suggestions that were dismissed; "*" is all of them. */
  quiet?: string[] | undefined;
};

export const newId = (): Id => crypto.randomUUID();
export const emptyDoc = (): Doc => ({ type: "doc", content: [{ type: "paragraph" }] });
export const emptyScene = (id: Id): Scene => ({ id, title: "", summary: "", body: emptyDoc(), at: { x: 0, y: 0 } });

export function newCampaign(name: string): Campaign {
  const scene = emptyScene(newId());
  return {
    format: "gme-campaign",
    version: 2,
    id: newId(),
    name,
    styleId: "paper",
    rulesId: null,
    updatedAt: Date.now(),
    chapters: [{ id: newId(), title: "", sceneIds: [scene.id] }],
    scenes: { [scene.id]: scene },
    entities: {},
    links: [],
    ideas: [],
  };
}

/** What is kept under `id`. Ids come from files and addresses, and "constructor" is no one's name for a scene. */
export const own = <T>(all: Record<Id, T>, id: Id | null | undefined): T | undefined => (id != null && Object.hasOwn(all, id) ? all[id] : undefined);

const id = z.string().check(z.minLength(1), z.maxLength(200));
/** What the editor knows. Anything else would make it drop the whole text, so it's refused at the door. */
export const NODE_TYPES = ["paragraph", "heading", "text", "hardBreak", "horizontalRule", "bulletList", "orderedList", "listItem", "blockquote", "mention", "secret"] as const;
export const MARK_TYPES = ["bold", "italic", "strike"] as const;
const attrs = z.optional(z.record(z.string(), z.unknown()));
const node: z.ZodMiniType<Node> = z.lazy(() =>
  z.object({
    type: z.enum(NODE_TYPES),
    text: z.optional(z.string().check(z.minLength(1))),
    attrs,
    marks: z.optional(z.array(z.object({ type: z.enum(MARK_TYPES), attrs }))),
    content: z.optional(z.array(node)),
  }),
);
const INLINE = new Set(["text", "hardBreak", "mention"]);
/** What may be in what, as the editor has it. Text put together in another way it would open as empty, and then store as empty. */
function fits({ type, text, content = [] }: Node | Doc & { text?: undefined }): boolean {
  if ((type === "text") !== (text !== undefined)) return false;
  const all = (ok: (n: Node) => boolean) => content.every((n) => ok(n) && fits(n));
  const block = (n: Node) => !INLINE.has(n.type) && n.type !== "listItem";
  switch (type) {
    case "text": case "hardBreak": case "mention": case "horizontalRule": return content.length === 0;
    case "paragraph": case "heading": return all((n) => INLINE.has(n.type));
    case "bulletList": case "orderedList": return content.length > 0 && all((n) => n.type === "listItem");
    case "listItem": return content[0]?.type === "paragraph" && all(block);
    case "doc": return all(block);
    default: return content.length > 0 && all(block);
  }
}
const doc = z.object({ type: z.literal("doc"), content: z.array(node) }).check(z.refine((d) => fits(d)));
const asks = z.optional(z.array(z.string()));
const campaign = z.object({
  format: z.literal("gme-campaign"),
  version: z.literal([1, 2]),
  id,
  name: z.string(),
  styleId: z.string(),
  rulesId: z.nullable(z.string()),
  // Looked at one by one in `mend`, so a fault in one doesn't cost the whole campaign.
  rules: z.optional(z.record(z.string(), z.unknown())),
  updatedAt: z.number(),
  chapters: z.array(z.object({ id, title: z.string(), sceneIds: z.array(id) })),
  scenes: z.record(id, z.object({ id, title: z.string(), summary: z.string(), body: doc, at: z.object({ x: z.number(), y: z.number() }), asks })),
  entities: z.record(id, z.object({ id, kind: z.enum(KINDS), name: z.string(), note: z.string(), body: doc, asks, sheets: z.optional(z.record(z.string(), z.object({ sheet: z.nullable(z.string()), values: z.record(z.string(), z.record(z.string(), z.unknown())) }))) })),
  links: z.array(z.object({ id, from: id, to: id, when: z.string() })),
  ideas: z.array(z.object({ id, text: z.string() })),
  quiet: z.optional(z.array(z.string())),
});

export type Parsed = { ok: true; campaign: Campaign } | { ok: false; reason: "not-a-campaign" | "newer" | "broken" };

/**
 * Reads a campaign from anywhere: a file, the browser's storage. What doesn't
 * hang together (an arrow to a scene that isn't there) is mended, not refused.
 */
export function parseCampaign(data: unknown): Parsed {
  if (typeof data !== "object" || data === null || (data as { format?: unknown }).format !== "gme-campaign") {
    return { ok: false, reason: "not-a-campaign" };
  }
  const version = (data as { version?: unknown }).version;
  if (typeof version === "number" && version > 2) return { ok: false, reason: "newer" };
  let result;
  try {
    result = campaign.safeParse(data);
  } catch {
    return { ok: false, reason: "broken" }; // text nested past what the reader can follow
  }
  return result.success ? { ok: true, campaign: mend(result.data) } : { ok: false, reason: "broken" };
}

/** The year 9999, and a board far larger than anyone's. Past these, dates can't be shown and sums go wrong. */
const LATEST = Date.UTC(9999, 0), FARTHEST = 1e6;
const near = (n: number) => Math.max(-FARTHEST, Math.min(FARTHEST, n));
const written = (d: Doc): Doc => (d.content.length ? d : { type: "doc", content: [{ type: "paragraph" }] });

/** The first keeps its id; others that came with the same get their own. */
function apart<T extends { id: Id }>(all: T[]): T[] {
  const seen = new Set<Id>();
  return all.map((x) => (seen.has(x.id) ? { ...x, id: newId() } : (seen.add(x.id), x)));
}

const eachOf = <T, U>(all: Record<string, T>, fn: (x: T, key: string) => U | undefined): Record<string, U> =>
  Object.fromEntries(Object.entries(all).flatMap(([key, x]) => { const y = fn(x, key); return y === undefined ? [] : [[key, y]]; }));
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === "number" && Math.abs(v) <= LIMITS.number;
/** What was filled in. Only what can't be understood is let go of, never what stands beside it, and text may be as long as anyone writes. */
const mendValues = (values: Record<string, unknown>, inRow = false): Values =>
  eachOf(values, (raw): Value | undefined => {
    if (typeof raw === "string" || isNumber(raw)) return raw;
    if (!Array.isArray(raw)) return undefined;
    if (!raw.some(isObject)) return raw.filter(isNumber);
    return inRow ? undefined : apart(raw.flatMap((r: unknown): Row[] => (isObject(r) && typeof r["id"] === "string" && r["id"] && isObject(r["values"]) ? [{ id: r["id"], values: mendValues(r["values"], true) }] : [])).slice(0, LIMITS.rows));
  });

function mend(raw: z.output<typeof campaign>): Campaign {
  const rules = eachOf(raw.rules ?? {}, (x, key) => { const read = rulesSchema.safeParse(x); return read.success && read.data.id === key ? read.data : undefined; });
  const entities = eachOf(raw.entities, ({ sheets, ...e }): Entity => ({ ...e, ...(sheets && { sheets: eachOf(sheets, ({ sheet, values }) => ({ sheet, values: eachOf(values, (v) => mendValues(v)) })) }) }));
  const c: Campaign = { ...raw, version: 2, entities, rules: raw.rules && rules, rulesId: Object.hasOwn(rules, raw.rulesId ?? "") ? raw.rulesId : null };
  const has = (sceneId: Id) => Object.hasOwn(c.scenes, sceneId);
  const placed = new Set<Id>();
  const chapters = apart(c.chapters).map((chapter) => ({
    ...chapter,
    sceneIds: chapter.sceneIds.filter((s) => has(s) && !placed.has(s) && placed.add(s)),
  }));
  if (chapters.length === 0) chapters.push({ id: newId(), title: "", sceneIds: [] });
  chapters[0]!.sceneIds.push(...Object.keys(c.scenes).filter((s) => !placed.has(s)));
  const keyed = <T extends { id: Id; body: Doc } & Asks>(all: Record<Id, T>, and = (x: T) => x) =>
    Object.fromEntries(Object.entries(all).map(([key, value]) => [key, and({ ...value, id: key, body: written(value.body), ...(value.asks && { asks: [...new Set(value.asks.slice(0, 20).map((ask) => ask.slice(0, 300)))] }) })]));
  return {
    ...c,
    updatedAt: c.updatedAt >= 0 && c.updatedAt <= LATEST ? c.updatedAt : Date.now(),
    chapters,
    scenes: keyed(c.scenes, (s) => ({ ...s, at: { x: near(s.at.x), y: near(s.at.y) } })),
    entities: keyed(c.entities),
    links: apart(c.links.filter((l) => has(l.from) && has(l.to) && l.from !== l.to)),
    ideas: apart(c.ideas),
  };
}
