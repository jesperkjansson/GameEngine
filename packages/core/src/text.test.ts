import { expect, it } from "vitest";
import { newCampaign, type Campaign, type Doc, type Node } from "./campaign";
import { addEntity, addIdea, addLink, addScene, editEntity, editScene, removeEntity } from "./ops";
import { mentionsIn, plain, playerView, secretsIn, unmention, withoutSecrets } from "./text";

const t = (text: string): Node => ({ type: "text", text });
const p = (...content: Node[]): Node => ({ type: "paragraph", content });
const at = (id: string, label: string): Node => ({ type: "mention", attrs: { id, label } });
const secret = (...content: Node[]): Node => ({ type: "secret", content });
const doc = (...content: Node[]): Doc => ({ type: "doc", content });

it("reads the words, with paragraphs apart", () => {
  expect(plain(doc(p(t("Upstairs "), at("i", "Ingrid Moe"), t(" is awake.")), p(t("All night."))))).toBe("Upstairs Ingrid Moe is awake.\nAll night.");
  expect(plain(doc({ type: "paragraph" }))).toBe("");
});
it("lists who is named, once each, in order", () => {
  expect(mentionsIn(doc(p(at("b", "B"), at("a", "A")), secret(p(at("b", "B"), at("c", "C")))))).toEqual(["b", "a", "c"]);
});
it("counts secrets", () => expect(secretsIn(doc(secret(p(t("x"))), p(t("y")), secret(p(t("z")))))).toBe(2));
it("takes secrets out wherever they are", () => {
  const nested = doc({ type: "bulletList", content: [{ type: "listItem", content: [p(t("open")), secret(p(t("hidden")))] }] });
  expect(JSON.stringify(withoutSecrets(nested))).not.toContain("hidden");
  expect(plain(withoutSecrets(nested))).toBe("open");
  expect(withoutSecrets(doc(secret(p(t("all")))))).toEqual(doc({ type: "paragraph" }));
});
it("keeps the name as plain text when someone is gone", () => {
  expect(unmention(doc(p(t("See "), at("i", "Ingrid"), at("o", "Olav"))), "i")).toEqual(doc(p(t("See "), t("Ingrid"), at("o", "Olav"))));
});

function skarv() {
  let c: Campaign = newCampaign("Skarv");
  const chapter = c.chapters[0]!.id, first = c.chapters[0]!.sceneIds[0]!;
  const two = addScene(c, chapter, { title: "The dark tower" });
  const open = addEntity(two.campaign, "person", "Ingrid Moe");
  const hidden = addEntity(open.campaign, "person", "The BETRAYAL captain");
  c = addLink(hidden.campaign, first, two.id, "after the BETRAYAL");
  c = addIdea(c, "BETRAYAL at dawn");
  c = editEntity(c, open.id, { note: "knows of the BETRAYAL", body: doc(p(t("A keeper.")), secret(p(t("BETRAYAL")))) });
  c = editScene(c, two.id, { body: doc(p(at(open.id, "Ingrid Moe"), t(" is awake.")), secret(p(t("The BETRAYAL: "), at(hidden.id, "The BETRAYAL captain")))) });
  return { c, open: open.id, hidden: hidden.id, tower: two.id };
}

it("gives players nothing that is only for the game master", () => {
  const { c, open, hidden, tower } = skarv();
  const seen = playerView(c);
  expect(JSON.stringify(seen)).not.toContain("BETRAYAL");
  expect(seen.entities[hidden]).toBeUndefined();
  expect(seen.entities[open]).toMatchObject({ name: "Ingrid Moe", note: "" });
  expect(plain(seen.entities[open]!.body)).toBe("A keeper.");
  expect(plain(seen.scenes[tower]!.body)).toBe("Ingrid Moe is awake.");
  expect(JSON.stringify(c)).toContain("BETRAYAL");
});
it("gives players no one who is only named on the page of someone they don't know", () => {
  const s = skarv();
  const c = editEntity(s.c, s.hidden, { body: doc(p(at("third", "Third"))) });
  c.entities["third"] = { id: "third", kind: "person", name: "Third", note: "", body: doc() };
  expect(playerView(c).entities["third"]).toBeUndefined();
});
it("follows names from one open page to another", () => {
  const s = skarv();
  const c = editEntity(s.c, s.open, { body: doc(p(at("third", "Third"))) });
  c.entities["third"] = { id: "third", kind: "person", name: "Third", note: "", body: doc() };
  expect(playerView(c).entities["third"]).toBeDefined();
});
it("removing someone leaves their name in every text", () => {
  const { c, open, hidden, tower } = skarv();
  const now = removeEntity(c, open);
  expect(now.entities[open]).toBeUndefined();
  expect(mentionsIn(now.scenes[tower]!.body)).toEqual([hidden]);
  expect(plain(now.scenes[tower]!.body)).toContain("Ingrid Moe is awake.");
});
it("removing someone leaves the name they have now, not the one they had when written", () => {
  const { c, open, tower } = skarv();
  const now = removeEntity(editEntity(c, open, { name: "Ingrid Skarv" }), open);
  expect(plain(now.scenes[tower]!.body)).toContain("Ingrid Skarv is awake.");
});
it("gives players no scene's summary, and only the names people have now", () => {
  const { c, open, tower } = skarv();
  const now = editEntity(editScene(c, tower, { summary: "Ingrid is the MURDERER" }), open, { name: "Astrid" });
  const seen = JSON.stringify(playerView(now));
  expect(seen).not.toContain("MURDERER");
  expect(seen).toContain("Astrid");
  expect(seen).not.toContain("Ingrid Moe");
});

it("never shows players a prompt or what was dismissed", () => {
  let c = newCampaign("x");
  const at = c.chapters[0]!.sceneIds[0]!, made = addEntity(c, "person", "Nils");
  c = editEntity(made.campaign, made.id, { asks: ["What does he hide?"] });
  c = { ...editScene(c, at, { asks: ["Who lies here?"], body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "mention", attrs: { id: made.id, label: "Nils" } }] }] } }), quiet: ["wants:x"] };
  const seen = JSON.stringify(playerView(c));
  expect(seen).toContain("Nils");
  for (const hidden of ["Who lies here?", "What does he hide?", "wants:x"]) expect(seen).not.toContain(hidden);
});
