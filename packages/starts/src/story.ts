import { SPACE, emptyDoc, newCampaign, newId, type Campaign, type Entity, type Id, type Kind, type Node, type Scene } from "@gme/core";
import { MARK, source, type Method, type Thing } from "./method";

/** From answers to a story. An answer is used just as it was written; only names are ever put into other words. */

/** What was written, by the question's id: one for each field. */
export type Answers = Record<string, string[]>;

/** The longest answer that can be a title or a name. */
const TITLE = 60;
/** The longest name that fits in a sentence of ours. */
const IN_A_LINE = 40;
/** The longest that stands as a note under a name; more than that is text. */
const NOTE = 200;

const given = (a: Answers, id: string): string[] => (Object.hasOwn(a, id) ? a[id]! : []);
const isShort = (s: string, most = TITLE) => s.length > 0 && s.length <= most && !s.includes("\n");

/** "Ingrid, who keeps the lighthouse" → Ingrid, and the rest. */
export function split(answer: string): { name: string; rest: string } {
  const at = answer.indexOf(",");
  return at < 0 ? { name: answer.trim(), rest: "" } : { name: answer.slice(0, at).trim(), rest: answer.slice(at + 1).trim() };
}

/** What was answered to "clues.1", or nothing. */
function answer(m: Method, a: Answers, from: string | undefined): string {
  const s = from === undefined ? null : source(m, from);
  return s ? (given(a, m.questions[s.question]!.id)[s.field] ?? "").trim() : "";
}

type Said = { title: string; note: string; text: string[] };
/** What something is called, and what there is to write about it. Notes are for the game master, and so is the text of all but scenes. */
function said(m: Method, a: Answers, t: Thing): Said {
  const whole = answer(m, a, t.from);
  const more = (t.adds ?? []).map((from) => answer(m, a, from)).filter(Boolean);
  if (t.type === "scene") return isShort(whole) && t.as !== "text" ? { title: whole, note: "", text: more } : { title: t.title, note: "", text: [whole, ...more].filter(Boolean) };
  const { name, rest } = split(whole);
  if (!isShort(name) || t.as === "text") return { title: t.title, note: "", text: [whole, ...more].filter(Boolean) };
  return isShort(rest, NOTE) || !rest ? { title: name, note: rest, text: more } : { title: name, note: "", text: [rest, ...more] };
}

/** "The Hotel Astoria", or "A great library", in the middle of a sentence and no longer new. */
const midway = (name: string) => name.replace(/^(The|An?) (?=.)/, "the ");

export function lead(m: Method, question: number, a: Answers): string {
  const line = m.questions[question]?.lead;
  if (!line) return "";
  let missing = false;
  const text = line.text.replace(MARK, (_, key: string, at: number) => {
    const from = m.things.find((t) => t.key === key)?.from;
    const { name } = split(answer(m, a, from));
    if (!isShort(name, IN_A_LINE)) missing = true;
    return at === 0 ? name : midway(name);
  });
  return missing ? line.without : text;
}

export type Spot = { key: string; type: "scene" | Kind; label: string; col: number; row: number; state: "drawn" | "open" | "waiting"; /** The questions it's made of, the first first. */ sources: { question: number; field: number }[] };
export type Sketch = { things: Spot[]; paths: { from: string; to: string; type: "way" | "with"; drawn: boolean }[] };

/** Every answer that becomes a part of this. */
const parts = (t: Thing): string[] => [t.from, t.secret, ...(t.adds ?? [])].filter((from) => from !== undefined);

/** The story as it is so far. `now` is the question being asked; without it the story is finished. */
export function sketch(m: Method, a: Answers, now?: number): Sketch {
  const things = m.things.map((t): Spot => {
    const from = parts(t), sources = from.map((f) => source(m, f)!);
    const done = now === undefined;
    const isDrawn = from.some((f) => answer(m, a, f)) || (done && (t.type === "scene" || !from.length));
    const isOpen = !done && sources.some((s) => s.question === now || (t.type === "scene" && s.question < now));
    return { key: t.key, type: t.type, label: said(m, a, t).title, col: t.col, row: t.row, state: isDrawn ? "drawn" : isOpen ? "open" : "waiting", sources };
  });
  const state = new Map(things.map((t) => [t.key, t.state]));
  const paths = m.things.flatMap((t) => [
    ...(t.leads ?? []).map((to) => ({ from: t.key, to, type: "way" as const, drawn: state.get(t.key) !== "waiting" && state.get(to) !== "waiting" })),
    ...(t.holds ?? []).map((to) => ({ from: t.key, to, type: "with" as const, drawn: state.get(t.key) !== "waiting" && state.get(to) === "drawn" })),
  ]);
  return { things, paths };
}

const paragraph = (...content: Node[]): Node => (content.length ? { type: "paragraph", content } : { type: "paragraph" });
const paragraphs = (text: string): Node[] => text.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => paragraph({ type: "text", text: line }));

export function build(m: Method, a: Answers, name: string, styleId: string): Campaign {
  const ids = new Map<string, Id>(m.things.map((t) => [t.key, newId()]));
  const made = new Map<string, Entity>();
  const skipped = new Map<string, string[]>();
  /** What was asked about this and not answered. */
  const unanswered = (t: Thing) => parts(t).filter((from) => !answer(m, a, from)).map((from) => m.questions[source(m, from)!.question]!.ask);

  for (const t of m.things) {
    if (t.type === "scene") continue;
    const open = unanswered(t);
    if (open.length && open.length === parts(t).length) {
      skipped.set(t.key, open);
      continue;
    }
    const { title, note, text } = said(m, a, t);
    // Too long for a note, it's still only for the game master: who hides what is often in the same sentence.
    const secret = [...text, answer(m, a, t.secret)].flatMap(paragraphs);
    const asks = [...new Set([...open, ...(t.asks ?? [])])];
    made.set(t.key, { id: ids.get(t.key)!, kind: t.type, name: title, note, body: secret.length ? { type: "doc", content: [{ type: "secret", content: secret }] } : emptyDoc(), ...(asks.length && { asks }) });
  }

  /** "Ingrid, Saltholm", each a link. */
  const named = (keys: string[] | undefined): Node[] => {
    const here = (keys ?? []).flatMap((k) => made.get(k) ?? []);
    return here.length ? [paragraph(...here.flatMap((e, i): Node[] => [...(i ? [{ type: "text", text: ", " }] : []), { type: "mention", attrs: { id: e.id, label: e.name } }]))] : [];
  };
  /** Each question that was skipped is asked once more, in the first scene it has to do with. */
  const asked = new Set<string>();
  const scenes: Scene[] = m.things.filter((t) => t.type === "scene").map((t) => {
    const { title, text } = said(m, a, t);
    const secret = [...paragraphs(answer(m, a, t.secret)), ...named(t.secretly)];
    const content = [...text.flatMap(paragraphs), ...named(t.holds), ...(secret.length ? [{ type: "secret", content: secret }] : [])];
    const others = [...(t.holds ?? []), ...(t.secretly ?? [])].flatMap((k) => (skipped.has(k) && !asked.has(k) && asked.add(k) ? skipped.get(k)! : []));
    const asks = [...new Set([...unanswered(t), ...others, ...(t.asks ?? [])])];
    return {
      id: ids.get(t.key)!, title, summary: "", body: content.length ? { type: "doc", content } : emptyDoc(),
      at: { x: t.col * SPACE.x, y: (t.row * SPACE.y) / 2 }, ...(asks.length && { asks }),
    };
  });

  const inChapter = (i: number) => m.things.filter((t) => t.type === "scene" && (t.chapter ?? 0) === i).map((t) => ids.get(t.key)!);
  return {
    ...newCampaign(name),
    styleId,
    chapters: m.chapters.map((title, i) => ({ id: newId(), title, sceneIds: inChapter(i) })),
    scenes: Object.fromEntries(scenes.map((s) => [s.id, s])),
    entities: Object.fromEntries([...made.values()].map((e) => [e.id, e])),
    links: m.things.flatMap((t) => (t.leads ?? []).map((to) => ({ id: newId(), from: ids.get(t.key)!, to: ids.get(to)!, when: "" }))),
  };
}
