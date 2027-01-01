import * as z from "zod/mini";

/** What a campaign is: one plain object, kept as it is in the browser and in files. */

export type Id = string;

export const KINDS = ["person", "place", "item", "group", "clue", "handout"] as const;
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

export type Scene = { id: Id; title: string; summary: string; body: Doc; at: { x: number; y: number } };
export type Entity = { id: Id; kind: Kind; name: string; note: string; body: Doc };
/** An arrow between two scenes; `when` says what makes the players go that way. */
export type Link = { id: Id; from: Id; to: Id; when: string };
export type Chapter = { id: Id; title: string; sceneIds: Id[] };
export type Idea = { id: Id; text: string };

export type Campaign = {
  format: "gme-campaign";
  version: 1;
  id: Id;
  name: string;
  styleId: string;
  rulesId: string | null;
  updatedAt: number;
  chapters: Chapter[];
  scenes: Record<Id, Scene>;
  entities: Record<Id, Entity>;
  links: Link[];
  ideas: Idea[];
};

export const newId = (): Id => crypto.randomUUID();
export const emptyDoc = (): Doc => ({ type: "doc", content: [{ type: "paragraph" }] });
export const emptyScene = (id: Id): Scene => ({ id, title: "", summary: "", body: emptyDoc(), at: { x: 0, y: 0 } });

export function newCampaign(name: string): Campaign {
  const scene = emptyScene(newId());
  return {
    format: "gme-campaign",
    version: 1,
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
const doc = z.object({ type: z.literal("doc"), content: z.array(node) });
const campaign = z.object({
  format: z.literal("gme-campaign"),
  version: z.literal(1),
  id,
  name: z.string(),
  styleId: z.string(),
  rulesId: z.nullable(z.string()),
  updatedAt: z.number(),
  chapters: z.array(z.object({ id, title: z.string(), sceneIds: z.array(id) })),
  scenes: z.record(id, z.object({ id, title: z.string(), summary: z.string(), body: doc, at: z.object({ x: z.number(), y: z.number() }) })),
  entities: z.record(id, z.object({ id, kind: z.enum(KINDS), name: z.string(), note: z.string(), body: doc })),
  links: z.array(z.object({ id, from: id, to: id, when: z.string() })),
  ideas: z.array(z.object({ id, text: z.string() })),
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
  if (typeof version === "number" && version > 1) return { ok: false, reason: "newer" };
  let result;
  try {
    result = campaign.safeParse(data);
  } catch {
    return { ok: false, reason: "broken" }; // text nested past what the reader can follow
  }
  return result.success ? { ok: true, campaign: mend(result.data) } : { ok: false, reason: "broken" };
}

function mend(c: Campaign): Campaign {
  const has = (sceneId: Id) => Object.hasOwn(c.scenes, sceneId);
  const placed = new Set<Id>();
  const chapters = c.chapters.map((chapter) => ({
    ...chapter,
    sceneIds: chapter.sceneIds.filter((s) => has(s) && !placed.has(s) && placed.add(s)),
  }));
  if (chapters.length === 0) chapters.push({ id: newId(), title: "", sceneIds: [] });
  chapters[0]!.sceneIds.push(...Object.keys(c.scenes).filter((s) => !placed.has(s)));
  const keyed = <T extends { id: Id }>(all: Record<Id, T>) =>
    Object.fromEntries(Object.entries(all).map(([key, value]) => [key, { ...value, id: key }]));
  return {
    ...c,
    chapters,
    scenes: keyed(c.scenes),
    entities: keyed(c.entities),
    links: c.links.filter((l) => has(l.from) && has(l.to) && l.from !== l.to),
  };
}
