import { describe, expect, it } from "vitest";
import { newCampaign, parseCampaign, type Campaign } from "./campaign";
import { addScene } from "./ops";

const read = (c: unknown): Campaign => {
  const r = parseCampaign(c);
  if (!r.ok) throw new Error(r.reason);
  return r.campaign;
};

describe("newCampaign", () => {
  it("starts with one chapter, one empty scene and blank paper", () => {
    const c = newCampaign("The Skarv light");
    expect(c.name).toBe("The Skarv light");
    expect(c.styleId).toBe("paper");
    expect(c.chapters).toHaveLength(1);
    expect(Object.keys(c.scenes)).toEqual(c.chapters[0]!.sceneIds);
    expect(c.chapters[0]!.sceneIds).toHaveLength(1);
  });
});

describe("parseCampaign", () => {
  it("reads back what it wrote, unchanged", () => {
    const c = newCampaign("Skarv");
    expect(read(JSON.parse(JSON.stringify(c)))).toEqual(c);
  });
  it("says what is wrong", () => {
    expect(parseCampaign({ hello: 1 })).toEqual({ ok: false, reason: "not-a-campaign" });
    expect(parseCampaign(null)).toEqual({ ok: false, reason: "not-a-campaign" });
    expect(parseCampaign({ ...newCampaign("x"), version: 2 })).toEqual({ ok: false, reason: "newer" });
    expect(parseCampaign({ ...newCampaign("x"), scenes: 5 })).toEqual({ ok: false, reason: "broken" });
    expect(parseCampaign({ ...newCampaign("x"), version: "one" })).toEqual({ ok: false, reason: "broken" });
  });
  it("drops links and places in chapters that lead nowhere", () => {
    const c = newCampaign("x");
    const only = c.chapters[0]!.sceneIds[0]!;
    c.links.push({ id: "l", from: only, to: "gone", when: "" });
    c.chapters[0]!.sceneIds.push("gone", only);
    const r = read(c);
    expect(r.links).toEqual([]);
    expect(r.chapters[0]!.sceneIds).toEqual([only]);
  });
  it("gives a scene without a chapter a place last in the first one", () => {
    const c = newCampaign("x");
    const only = c.chapters[0]!.sceneIds[0]!;
    c.scenes["stray"] = { ...c.scenes[only]!, id: "stray" };
    expect(read(c).chapters[0]!.sceneIds).toEqual([only, "stray"]);
  });
  it("gives a campaign without chapters one", () => {
    const c = { ...newCampaign("x"), chapters: [] };
    expect(read(c).chapters).toHaveLength(1);
  });
  it("trusts the key a scene or person is kept under, not a different id inside", () => {
    const c = newCampaign("x");
    const only = c.chapters[0]!.sceneIds[0]!;
    c.scenes[only] = { ...c.scenes[only]!, id: "someone-else" };
    expect(read(c).scenes[only]!.id).toBe(only);
  });
  it("refuses text with something in it the editor doesn't know", () => {
    const c = newCampaign("x");
    const only = c.chapters[0]!.sceneIds[0]!;
    c.scenes[only]!.body = { type: "doc", content: [{ type: "iframe" }] };
    expect(parseCampaign(c)).toEqual({ ok: false, reason: "broken" });
  });
  const withText = (...content: unknown[]) => {
    const c = newCampaign("x");
    Object.values(c.scenes)[0]!.body = { type: "doc", content } as never;
    return c;
  };
  it("refuses text put together in a way the editor can't hold, which it would quietly empty", () => {
    const text = { type: "text", text: "a" }, p = { type: "paragraph", content: [text] };
    for (const bad of [
      { type: "text" }, text, { type: "paragraph", content: [{ type: "text" }] }, { type: "paragraph", content: [p] }, { type: "paragraph", text: "a" },
      { type: "bulletList", content: [p] }, { type: "bulletList" }, { type: "bulletList", content: [{ type: "listItem", content: [{ type: "secret", content: [p] }] }] },
      { type: "secret" }, { type: "listItem", content: [p] }, { type: "horizontalRule", content: [p] },
    ]) expect(parseCampaign(withText(bad)), JSON.stringify(bad)).toEqual({ ok: false, reason: "broken" });
    const good = withText(p, { type: "paragraph" }, { type: "heading", content: [{ type: "mention", attrs: {} }, { type: "hardBreak" }] }, { type: "horizontalRule" }, { type: "secret", content: [{ type: "blockquote", content: [p] }] }, { type: "orderedList", content: [{ type: "listItem", content: [p, { type: "bulletList", content: [{ type: "listItem", content: [p] }] }] }] });
    expect(read(good)).toEqual(good);
  });
  it("gives a text with nothing in it a line to write on", () => {
    expect(Object.values(read(withText()).scenes)[0]!.body).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });
  it("brings times and places nobody could have meant back to where they can be shown", () => {
    for (const updatedAt of [1e17, -1e17]) {
      const now = read({ ...newCampaign("x"), updatedAt }).updatedAt;
      expect(Math.abs(Date.now() - now)).toBeLessThan(1000);
    }
    const c = newCampaign("x");
    Object.values(c.scenes)[0]!.at = { x: 1e300, y: -1e300 };
    const r = read(c);
    const { campaign, id } = addScene(r, r.chapters[0]!.id); // went round for ever
    expect(campaign.scenes[id]!.at.x).not.toBe(Object.values(r.scenes)[0]!.at.x);
  });
  it("tells apart chapters, ways and ideas that came with the same id", () => {
    const c = newCampaign("x");
    c.chapters.push({ ...c.chapters[0]!, title: "Two", sceneIds: [] });
    c.ideas.push({ id: "i", text: "one" }, { id: "i", text: "two" });
    const r = read(c);
    expect(new Set(r.chapters.map((x) => x.id)).size).toBe(2);
    expect(r.chapters[0]!.id).toBe(c.chapters[0]!.id);
    expect(new Set(r.ideas.map((x) => x.id)).size).toBe(2);
  });
});

describe("prompts and what was dismissed", () => {
  const c = newCampaign("x"), id = c.chapters[0]!.sceneIds[0]!;
  const asking = (asks: unknown) => ({ ...c, quiet: ["nobody"], scenes: { [id]: { ...c.scenes[id], asks } } });
  it("come back as they were", () => expect(read(asking(["Who lies here?"]))).toEqual(asking(["Who lies here?"])));
  it("needn't be there, as in older campaigns", () => expect(read(c).scenes[id]).not.toHaveProperty("asks"));
  it("are kept to a size that can be read", () => {
    const asks = read(asking(["a".repeat(5000), ...Array.from({ length: 50 }, (_, i) => `b${i}`)])).scenes[id]!.asks!;
    expect(asks).toHaveLength(20);
    expect(asks[0]).toHaveLength(300);
    expect(read(asking(["a", "b", "a", `${"c".repeat(300)}1`, `${"c".repeat(300)}2`])).scenes[id]!.asks).toHaveLength(3);
  });
});
