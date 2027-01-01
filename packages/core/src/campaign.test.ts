import { describe, expect, it } from "vitest";
import { newCampaign, parseCampaign, type Campaign } from "./campaign";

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
});
