import { beforeEach, describe, expect, it } from "vitest";
import { newCampaign, type Campaign, type Id } from "./campaign";
import * as ops from "./ops";

let c: Campaign, first: Id, chapter: Id;
beforeEach(() => {
  c = newCampaign("Skarv");
  chapter = c.chapters[0]!.id;
  first = c.chapters[0]!.sceneIds[0]!;
});
const scene = (from: Campaign, title: string, chapterId = chapter) => ops.addScene(from, chapterId, { title });

describe("scenes", () => {
  it("adds one last in its chapter", () => {
    const r = scene(c, "Low tide");
    expect(r.campaign.chapters[0]!.sceneIds).toEqual([first, r.id]);
    expect(r.campaign.scenes[r.id]!.title).toBe("Low tide");
  });
  it("places a new one beside the others, never on top", () => {
    let now = c;
    for (let i = 0; i < 12; i++) now = scene(now, `s${i}`).campaign;
    const spots = Object.values(now.scenes).map((s) => `${s.at.x},${s.at.y}`);
    expect(new Set(spots).size).toBe(spots.length);
  });
  it("edits one and leaves the rest alone", () => {
    const r = ops.editScene(c, first, { title: "Washed ashore" });
    expect(r.scenes[first]).toEqual({ ...c.scenes[first], title: "Washed ashore" });
  });
  it("takes a removed scene's links and place with it", () => {
    const a = scene(c, "A"), b = scene(a.campaign, "B");
    let now = ops.addLink(b.campaign, first, a.id);
    now = ops.addLink(now, a.id, b.id);
    now = ops.addLink(now, first, b.id);
    now = ops.removeScene(now, a.id);
    expect(now.scenes[a.id]).toBeUndefined();
    expect(now.chapters[0]!.sceneIds).toEqual([first, b.id]);
    expect(now.links.map((l) => [l.from, l.to])).toEqual([[first, b.id]]);
  });
  it("moves within a chapter and to another", () => {
    const a = scene(c, "A"), b = scene(a.campaign, "B");
    const two = ops.addChapter(b.campaign, "Two");
    const other = two.chapters[1]!.id;
    expect(ops.moveScene(two, b.id, chapter, 0).chapters[0]!.sceneIds).toEqual([b.id, first, a.id]);
    expect(ops.moveScene(two, first, chapter, 2).chapters[0]!.sceneIds).toEqual([a.id, b.id, first]);
    const moved = ops.moveScene(two, a.id, other, 99);
    expect(moved.chapters.map((x) => x.sceneIds)).toEqual([[first, b.id], [a.id]]);
  });
  it("does nothing for a scene or chapter that isn't there", () => {
    expect(ops.editScene(c, "gone", { title: "x" })).toBe(c);
    expect(ops.removeScene(c, "gone")).toBe(c);
    expect(ops.moveScene(c, first, "gone", 0)).toBe(c);
  });
});

describe("chapters", () => {
  it("loses no scene when one is removed", () => {
    const two = ops.addChapter(c, "Two");
    const s = scene(two, "S", two.chapters[1]!.id);
    const now = ops.removeChapter(s.campaign, two.chapters[1]!.id);
    expect(now.chapters).toHaveLength(1);
    expect(now.chapters[0]!.sceneIds).toEqual([first, s.id]);
    const firstGone = ops.removeChapter(s.campaign, chapter);
    expect(firstGone.chapters[0]!.sceneIds).toEqual([first, s.id]);
  });
  it("keeps the last one", () => expect(ops.removeChapter(c, chapter)).toBe(c));
  it("renames", () => expect(ops.renameChapter(c, chapter, "The storm").chapters[0]!.title).toBe("The storm"));
});

describe("links", () => {
  it("refuses a scene to itself, a pair already linked, and a scene that isn't there", () => {
    const a = scene(c, "A");
    const now = ops.addLink(a.campaign, first, a.id, "if they search");
    expect(now.links).toMatchObject([{ from: first, to: a.id, when: "if they search" }]);
    expect(ops.addLink(now, first, a.id)).toBe(now);
    expect(ops.addLink(now, a.id, a.id)).toBe(now);
    expect(ops.addLink(now, a.id, "gone")).toBe(now);
    expect(ops.addLink(now, a.id, first).links).toHaveLength(2);
  });
  it("edits and removes", () => {
    const a = scene(c, "A");
    const now = ops.addLink(a.campaign, first, a.id);
    const l = now.links[0]!.id;
    expect(ops.editLink(now, l, "at dawn").links[0]!.when).toBe("at dawn");
    expect(ops.removeLink(now, l).links).toEqual([]);
  });
});

describe("people, places and ideas", () => {
  it("adds and edits", () => {
    const r = ops.addEntity(c, "person", "Ingrid Moe");
    expect(r.campaign.entities[r.id]).toMatchObject({ kind: "person", name: "Ingrid Moe", note: "" });
    expect(ops.editEntity(r.campaign, r.id, { note: "keeper" }).entities[r.id]!.note).toBe("keeper");
  });
  it("edits an idea", () => {
    const now = ops.addIdea(c, "A bell");
    expect(ops.editIdea(now, now.ideas[0]!.id, "Two bells").ideas[0]!.text).toBe("Two bells");
  });
  it("turns an idea into a scene", () => {
    const now = ops.addIdea(c, "The bell that rings twice");
    const r = ops.ideaToScene(now, now.ideas[0]!.id, chapter);
    expect(r.ideas).toEqual([]);
    expect(Object.values(r.scenes).map((s) => s.title)).toContain("The bell that rings twice");
    expect(ops.removeIdea(now, now.ideas[0]!.id).ideas).toEqual([]);
  });
});

it("never changes the campaign it is given", () => {
  const a = scene(c, "A");
  const p = ops.addEntity(ops.addIdea(ops.addChapter(ops.addLink(a.campaign, first, a.id), "Two"), "idea"), "person", "P");
  const full = p.campaign, before = structuredClone(full), link = full.links[0]!.id, two = full.chapters[1]!.id, idea = full.ideas[0]!.id;
  ops.addChapter(full, "x"); ops.renameChapter(full, two, "x"); ops.removeChapter(full, chapter);
  ops.addScene(full, two); ops.editScene(full, first, { title: "x" }); ops.removeScene(full, first); ops.moveScene(full, first, two, 0);
  ops.addLink(full, a.id, first); ops.editLink(full, link, "x"); ops.removeLink(full, link);
  ops.addEntity(full, "place", "x"); ops.editEntity(full, p.id, { name: "x" }); ops.removeEntity(full, p.id);
  ops.addIdea(full, "x"); ops.editIdea(full, idea, "x"); ops.removeIdea(full, idea); ops.ideaToScene(full, idea, two);
  expect(full).toEqual(before);
});
