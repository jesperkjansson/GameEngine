import { expect, it } from "vitest";
import { newCampaign, type Doc } from "./campaign";
import { addEntity, addIdea, addScene, editEntity, editScene } from "./ops";
import { search } from "./search";

const doc = (text: string): Doc => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
function campaign() {
  let c = newCampaign("x");
  const chapter = c.chapters[0]!.id, first = c.chapters[0]!.sceneIds[0]!;
  c = editScene(c, first, { title: "Washed ashore", body: doc("A long way off, old Sjögren keeps a lantern in the window of the boathouse, and nobody knows why he does.") });
  c = addScene(c, chapter, { title: "The lantern room" }).campaign;
  c = addEntity(c, "person", "Nils Sjögren").campaign;
  return addIdea(c, "Who paid for the lantern oil?");
}

it("ignores case and accents", () => {
  expect(search(campaign(), "sjogren").map((r) => r.title)).toEqual(["Nils Sjögren", "Washed ashore"]);
  expect(search(campaign(), "SJÖGREN")).toHaveLength(2);
});
it("puts names before words in a text, and says what it found", () => {
  const found = search(campaign(), "lantern");
  expect(found.map((r) => r.kind)).toEqual(["scene", "idea", "scene"]);
  expect(found[2]!.extract).toContain("a lantern in");
  expect(found[2]!.extract.length).toBeLessThan(100);
});
it("needs every word, in any order", () => {
  expect(search(campaign(), "window lantern").map((r) => r.title)).toEqual(["Washed ashore"]);
  expect(search(campaign(), "window dragon")).toEqual([]);
});
it("finds nothing for nothing", () => expect(search(campaign(), "  ")).toEqual([]));
it("keeps to the limit", () => expect(search(campaign(), "lantern", 1)).toHaveLength(1));
it("knows people in a text by the name they have now", () => {
  const made = addEntity(campaign(), "person", "Ingrid"), c = made.campaign;
  const first = c.chapters[0]!.sceneIds[0]!;
  const now = editEntity(editScene(c, first, { body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "mention", attrs: { id: made.id, label: "Ingrid" } }, { type: "text", text: " waits" }] }] } }), made.id, { name: "Astrid" });
  expect(search(now, "astrid waits")).toMatchObject([{ id: first, extract: "Astrid waits" }]);
  expect(search(now, "ingrid")).toEqual([]);
});
