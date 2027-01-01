import { sheetLines } from "@gme/rules";
import type { Campaign, Doc, Kind, Node } from "./campaign";
import { KINDS, own } from "./campaign";
import { sheetOf } from "./rules";
import { mentionId, mentionLabel, playerView } from "./text";

/** A campaign as a text to read or print. */

const HEADINGS: Record<Kind, string> = { hero: "Heroes", person: "People", place: "Places", item: "Items", group: "Groups", clue: "Clues", handout: "Handouts" };
const MARKS: Record<string, string> = { bold: "**", italic: "*", strike: "~~" };
const escape = (text: string) => text.replace(/[\\*_`[\]<>~]/g, "\\$&").replace(/^(#{1,6} |[-+] |\d+\. )/, "\\$1");
const indent = (text: string, by: string) => text.replaceAll("\n", `\n${by}`).replaceAll(/\n +(?=\n)/g, "\n");
const quote = (text: string) => text.split("\n").map((line) => (line ? `> ${line}` : ">")).join("\n");

export function toMarkdown(campaign: Campaign, whom: "me" | "players"): string {
  const c = whom === "players" ? playerView(campaign) : campaign;

  const inline = (nodes: Node[] = []): string =>
    nodes
      .map((node) => {
        if (node.type === "hardBreak") return "  \n";
        const id = mentionId(node);
        if (id) return escape(own(c.entities, id)?.name || mentionLabel(node));
        const marks = (node.marks ?? []).map((m) => MARKS[m.type] ?? "");
        return marks.join("") + escape(node.text ?? "") + marks.toReversed().join("");
      })
      .join("");

  const block = (node: Node): string => {
    const inside = (between = "\n\n") => (node.content ?? []).map(block).filter(Boolean).join(between);
    switch (node.type) {
      case "heading": return `#### ${inline(node.content)}`;
      case "bulletList": return (node.content ?? []).map((item) => `- ${indent(block(item), "  ")}`).join("\n");
      case "orderedList": return (node.content ?? []).map((item, i) => `${i + 1}. ${indent(block(item), "   ")}`).join("\n");
      case "listItem": return inside("\n");
      case "blockquote": return quote(inside());
      case "secret": return quote(`**Only for the game master:** ${inside()}`);
      case "horizontalRule": return "---";
      default: return inline(node.content);
    }
  };
  const body = (doc: Doc) => doc.content.map(block);

  const sheet = (id: string) => {
    const has = sheetOf(c, id);
    return (has ? sheetLines(has.sheet, has.values) : []).flatMap(({ title, lines }) => [title && `#### ${escape(title)}`, lines.map((line) => `- ${indent(escape(line).replaceAll("\n", "  \n"), "  ")}`).join("\n")]);
  };

  const out = [`# ${escape(c.name) || "Untitled campaign"}`];
  c.chapters.forEach((chapter, i) => {
    out.push(chapter.title ? `## ${i + 1}. ${escape(chapter.title)}` : `## Chapter ${i + 1}`);
    for (const id of chapter.sceneIds) {
      const scene = c.scenes[id]!;
      out.push(`### ${escape(scene.title) || "Untitled scene"}`, scene.summary && `*${escape(scene.summary)}*`, ...body(scene.body));
      const ways = c.links.filter((l) => l.from === id);
      if (ways.length) {
        out.push("Leads to:", ways.map((l) => `- ${escape(c.scenes[l.to]!.title) || "Untitled scene"}${l.when ? ` (${escape(l.when)})` : ""}`).join("\n"));
      }
    }
  });
  for (const kind of KINDS) {
    const all = Object.values(c.entities).filter((e) => e.kind === kind);
    if (all.length) out.push(`## ${HEADINGS[kind]}`);
    for (const e of all) out.push(`### ${escape(e.name) || "No name"}`, e.note && `*${escape(e.note)}*`, ...body(e.body), ...sheet(e.id));
  }
  if (c.ideas.length) out.push("## Loose ideas", c.ideas.map((idea) => `- ${escape(idea.text)}`).join("\n"));
  return `${out.filter(Boolean).join("\n\n")}\n`;
}
