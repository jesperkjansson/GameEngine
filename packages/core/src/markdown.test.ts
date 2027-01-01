import { expect, it } from "vitest";
import { newCampaign, type Node } from "./campaign";
import { toMarkdown } from "./markdown";
import { addEntity, addLink, addScene, editEntity, editScene, renameChapter } from "./ops";

const t = (text: string, ...marks: string[]): Node => ({ type: "text", text, ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}) });
const p = (...content: Node[]): Node => ({ type: "paragraph", content });

function campaign() {
  let c = newCampaign("The Skarv light");
  const chapter = c.chapters[0]!.id, first = c.chapters[0]!.sceneIds[0]!;
  c = renameChapter(c, chapter, "The storm");
  const tower = addScene(c, chapter, { title: "The dark tower" });
  const ingrid = addEntity(tower.campaign, "person", "Ingrid Moe");
  c = editEntity(ingrid.campaign, ingrid.id, { note: "keeper" });
  c = editScene(c, first, {
    title: "Washed ashore", summary: "The light is out.",
    body: { type: "doc", content: [
      p(t("Salt", "bold"), t(" and *stars*, "), { type: "mention", attrs: { id: ingrid.id, label: "old name" } }),
      { type: "bulletList", content: [{ type: "listItem", content: [p(t("one"))] }, { type: "listItem", content: [p(t("two"))] }] },
      { type: "orderedList", content: [{ type: "listItem", content: [p(t("first"))] }] },
      { type: "secret", content: [p(t("She put it out.")), p(t("Herself."))] },
    ] },
  });
  return addLink(c, first, tower.id, "up the path");
}

it("writes everything for the game master", () => {
  expect(toMarkdown(campaign(), "me")).toBe(`# The Skarv light

## 1. The storm

### Washed ashore

*The light is out.*

**Salt** and \\*stars\\*, Ingrid Moe

- one
- two

1. first

> **Only for the game master:** She put it out.
>
> Herself.

Leads to:

- The dark tower (up the path)

### The dark tower

## People

### Ingrid Moe

*keeper*
`);
});
it("leaves secrets and notes out for players", () => {
  const text = toMarkdown(campaign(), "players");
  expect(text).toContain("### Ingrid Moe");
  for (const hidden of ["She put it out", "game master", "up the path", "keeper", "Leads to"]) expect(text).not.toContain(hidden);
});
it("names what has no name", () => {
  const c = newCampaign("");
  expect(toMarkdown(c, "me")).toBe("# Untitled campaign\n\n## Chapter 1\n\n### Untitled scene\n");
});
