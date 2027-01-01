import { own, type Campaign, type Doc, type Id, type Node } from "./campaign";

/**
 * Text, with two things of our own in it:
 *   { type: "mention", attrs: { id, label } }   someone or something named
 *   { type: "secret", content: [...] }          only for the game master
 * A mention shows the name its person has now; `label` is for when they're gone.
 */

const BLOCKS = new Set(["paragraph", "heading", "listItem", "secret", "blockquote", "bulletList", "orderedList"]);
export const mentionId = (node: Node): Id | null => (node.type === "mention" && typeof node.attrs?.["id"] === "string" ? node.attrs["id"] : null);
export const mentionLabel = (node: Node): string => String(node.attrs?.["label"] ?? "");

function walk(nodes: Node[], visit: (node: Node) => void) {
  for (const node of nodes) {
    visit(node);
    if (node.content) walk(node.content, visit);
  }
}

/** Every node through `change`: null takes it out. What's inside goes first. */
function rewrite(nodes: Node[], change: (node: Node) => Node | null): Node[] {
  return nodes.flatMap((node) => {
    const next = change(node);
    if (!next) return [];
    return [next.content ? { ...next, content: rewrite(next.content, change) } : next];
  });
}

/** The words alone, a line for each paragraph. People have the name they have in `who`, or else the one that was written. */
export function plain(doc: Doc, who: Campaign["entities"] = {}): string {
  const name = (node: Node) => own(who, mentionId(node))?.name || mentionLabel(node);
  const lines = (nodes: Node[]): string =>
    nodes.reduce((all, node) => {
      const text = node.type === "hardBreak" ? "\n" : (node.text ?? (node.type === "mention" ? name(node) : lines(node.content ?? [])));
      return all && text && BLOCKS.has(node.type) ? `${all}\n${text}` : all + text;
    }, "");
  return lines(doc.content);
}

export function mentionsIn(doc: Doc): Id[] {
  const found = new Set<Id>();
  walk(doc.content, (node) => {
    const id = mentionId(node);
    if (id) found.add(id);
  });
  return [...found];
}

export function secretsIn(doc: Doc): number {
  let n = 0;
  walk(doc.content, (node) => void (node.type === "secret" && n++));
  return n;
}

export function withoutSecrets(doc: Doc): Doc {
  const content = rewrite(doc.content, (node) => (node.type === "secret" ? null : node));
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

/** Takes the link away and leaves the name, as `name` or as it was written. */
export function unmention(doc: Doc, id: Id, name?: string): Doc {
  return {
    type: "doc",
    content: rewrite(doc.content, (node) => {
      if (mentionId(node) !== id) return node;
      const text = name || mentionLabel(node);
      return text ? { type: "text", text } : null;
    }),
  };
}

/**
 * The campaign as players may see it. Out go secrets, the game master's notes
 * and summaries, loose ideas, what the arrows say, and everyone who is only named in what
 * was taken out. Heroes are the players' own, with their sheets; no one else's sheet is here. Anything new in a campaign is hidden here until it is let through.
 */
export function playerView(c: Campaign): Campaign {
  /** Names as they are now: a name someone had before can be a secret too. */
  const open = (doc: Doc): Doc => ({
    type: "doc",
    content: rewrite(withoutSecrets(doc).content, (node) => {
      const name = own(c.entities, mentionId(node))?.name;
      return name ? { ...node, attrs: { ...node.attrs, label: name } } : node;
    }),
  });
  const scenes = Object.fromEntries(Object.entries(c.scenes).map(([id, scene]) => [id, { ...scene, body: open(scene.body) }]));
  const known: Campaign["entities"] = {};
  const meet = (doc: Doc) => {
    for (const id of mentionsIn(doc)) {
      const entity = own(c.entities, id);
      if (!entity || Object.hasOwn(known, id)) continue;
      known[id] = { id, kind: entity.kind, name: entity.name, note: "", body: open(entity.body) };
      meet(known[id].body);
    }
  };
  for (const scene of Object.values(scenes)) meet(scene.body);
  for (const { id, kind, name, body, sheets } of Object.values(c.entities)) {
    if (kind !== "hero") continue;
    const sheet = own(sheets ?? {}, c.rulesId);
    known[id] = { id, kind, name, note: "", body: open(body), ...(sheet && { sheets: { [c.rulesId!]: sheet } }) };
    meet(known[id].body);
  }
  const rules = own(c.rules ?? {}, c.rulesId);
  return {
    format: c.format,
    version: c.version,
    id: c.id,
    name: c.name,
    styleId: c.styleId,
    rulesId: c.rulesId,
    ...(rules && { rules: { [rules.id]: rules } }),
    updatedAt: c.updatedAt,
    chapters: c.chapters,
    scenes: Object.fromEntries(Object.values(scenes).map(({ id, title, body, at }) => [id, { id, title, summary: "", body, at }])),
    entities: known,
    links: [],
    ideas: [],
  };
}
