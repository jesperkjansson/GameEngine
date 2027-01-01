import type { Campaign, Id, Kind } from "./campaign";
import { plain } from "./text";

export type Found = { kind: "scene" | Kind | "idea"; id: Id; title: string; extract: string };

/** Lower case, accents off, and the same length as what went in, so places in one are places in the other. */
const fold = (text: string) => Array.from(text, (ch) => {
  const bare = ch.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return bare.length === ch.length ? bare : ch;
}).join("");

function around(text: string, at: number): string {
  const from = Math.max(0, at - 30), to = Math.min(text.length, at + 60);
  return `${from > 0 ? "… " : ""}${text.slice(from, to).replaceAll("\n", " ").trim()}${to < text.length ? " …" : ""}`;
}

/** Everything that holds all the words of `query`; what is named so comes first. */
export function search(c: Campaign, query: string, limit = 30): Found[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const named: Found[] = [], told: Found[] = [];
  const look = (kind: Found["kind"], id: Id, title: string, note: string, body: string) => {
    const name = fold(title);
    const text = [note, body].filter(Boolean).join("\n");
    const folded = fold(text);
    if (!words.every((w) => name.includes(w) || folded.includes(w))) return;
    const at = words.map((w) => folded.indexOf(w)).find((i) => i >= 0);
    (words.every((w) => name.includes(w)) ? named : told).push({ kind, id, title, extract: at === undefined ? text.split("\n")[0]!.slice(0, 90) : around(text, at) });
  };
  for (const s of Object.values(c.scenes)) look("scene", s.id, s.title, s.summary, plain(s.body, c.entities));
  for (const e of Object.values(c.entities)) look(e.kind, e.id, e.name, e.note, plain(e.body, c.entities));
  for (const i of c.ideas) look("idea", i.id, i.text, "", "");
  return [...named, ...told].slice(0, limit);
}
