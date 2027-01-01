import { emptyDoc, newId, type Campaign, type Doc, type Entity, type Id, type Kind, type Node } from "./campaign";

/** Names that are written in the story and belong to no one in it yet. Made for languages that give only names a capital. */

const WORD = String.raw`\p{Lu}[\p{L}\p{M}\p{N}'’-]*[\p{L}\p{N}]`;
const NAME = new RegExp(String.raw`(?<![\p{L}\p{N}'’-])${WORD}(?:[ \u00a0]${WORD})*`, "gu");
/** Nothing before it, or the end of a sentence, and maybe a quote mark that opens. */
const FIRST = /(?:^|[.!?:…]["”’»)\]]*\s+)[\s"“‘«„([–—-]*$|["“‘«„(]$/u;
const LEAST = 3, LEAST_INSIDE = 2, LONGEST = 60;
const NOT_NAMES = new Set(
  "monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december mr mrs ms miss dr sir lady lord captain".split(" "),
);
const key = (name: string) => name.toLocaleLowerCase("en");
const shouted = (name: string) => name === name.toUpperCase();

/** The words of each paragraph. What is named already stands as a mark that is no letter and ends nothing. */
function lines(doc: Doc): string[] {
  const all: string[] = [];
  const read = (nodes: Node[]) => {
    let line = "";
    for (const node of nodes) {
      if (node.type === "text") line += node.text;
      else if (node.type === "mention") line += "\ufffc";
      else if (node.type === "hardBreak") line += ". ";
      else if (node.content) read(node.content);
    }
    if (line) all.push(line);
  };
  read(doc.content);
  return all;
}

const noEnding = (name: string) => name.replace(/['’]s$/u, "");

/** How often each name is written inside a sentence, and every name that begins one. */
function found(c: Campaign): { inside: Map<string, number>; first: string[] } {
  const inside = new Map<string, number>(), first: string[] = [];
  const look = (line: string) => {
    for (const found of line.matchAll(NAME)) {
      const name = noEnding(found[0]);
      if (/^I['’]/.test(name)) continue;
      if (FIRST.test(line.slice(Math.max(0, found.index - 12), found.index))) first.push(name);
      else inside.set(name, (inside.get(name) ?? 0) + 1);
    }
  };
  for (const s of Object.values(c.scenes)) [s.summary, ...lines(s.body)].forEach(look);
  for (const e of Object.values(c.entities)) [e.note, ...lines(e.body)].forEach(look);
  return { inside, first };
}
/** First in a sentence, "To York" is York, unless there is a To York in the story too. */
const known = (name: string, inside: Map<string, number>) => [name, name.slice(name.indexOf(" ") + 1)].find((n) => inside.has(n));

export function namesIn(c: Campaign): { name: string; times: number }[] {
  const { inside, first } = found(c);
  // First in a sentence any word has a capital, so there a name counts only if it's known from elsewhere.
  const times = new Map(inside);
  for (const name of first) {
    const it = known(name, inside);
    if (it) times.set(it, times.get(it)! + 1);
  }
  const taken = new Set(Object.values(c.entities).flatMap((e) => [key(e.name), ...e.name.split(/\s+/).map(key)]));
  return [...times]
    .filter(([name, n]) => n >= LEAST && inside.get(name)! >= LEAST_INSIDE && name.length <= LONGEST && !shouted(name) && !NOT_NAMES.has(key(name)) && !taken.has(key(name)))
    .map(([name, n]) => ({ name, times: n }))
    .toSorted((a, b) => b.times - a.times);
}

/** A name as a whole word, wherever it's written. */
export const written = (name: string, flags: string) => new RegExp(String.raw`(?<![\p{L}\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)}(?![\p{L}\p{N}])`, flags);

/** Makes someone or something by that name, and links every place the name is written. Not inside a longer name: New York isn't York. */
export function linkName(c: Campaign, kind: Kind, name: string): { campaign: Campaign; id: Id } {
  const entity: Entity = { id: newId(), kind, name, note: "", body: emptyDoc() };
  const whole = written(name, "gu");
  const { inside } = found(c);
  const places = (text: string) => {
    const names = [...text.matchAll(NAME)];
    return [...text.matchAll(whole)].map((m) => m.index).filter((at) => {
      const around = names.find((n) => n.index <= at && n.index + n[0].length >= at + name.length);
      if (!around) return true;
      const full = noEnding(around[0]);
      return full === name || (known(full, inside) === name && FIRST.test(text.slice(Math.max(0, around.index - 12), around.index)));
    });
  };
  const link = (nodes: Node[]): Node[] =>
    nodes.flatMap((node) => {
      if (node.content) return [{ ...node, content: link(node.content) }];
      const at = node.type === "text" ? places(node.text!) : [];
      if (!at.length) return [node];
      const marks = node.marks ? { marks: node.marks } : {};
      const between = [...at, node.text!.length].map((end, i) => node.text!.slice(i ? at[i - 1]! + name.length : 0, end));
      return between.flatMap((text, i): Node[] => [
        ...(i ? [{ type: "mention", attrs: { id: entity.id, label: name }, ...marks }] : []),
        ...(text ? [{ type: "text", text, ...marks }] : []),
      ]);
    });
  const all = <T extends { body: Doc }>(things: Record<Id, T>) =>
    Object.fromEntries(Object.entries(things).map(([id, x]) => [id, { ...x, body: { type: "doc" as const, content: link(x.body.content) } }]));
  return { id: entity.id, campaign: { ...c, scenes: all(c.scenes), entities: { ...all(c.entities), [entity.id]: entity } } };
}
