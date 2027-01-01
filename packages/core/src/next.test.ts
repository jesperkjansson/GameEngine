import { describe, expect, it } from "vitest";
import { newCampaign, type Campaign, type Kind, type Node } from "./campaign";
import { nextSteps } from "./next";
import { addEntity, addLink, addScene, dropAsk, editEntity, editScene, hush } from "./ops";

/** Scenes by their texts; "@who" names someone. People are made as they're named in `people`. */
function make(scenes: string[], people: Record<string, Kind> = {}): { c: Campaign; ids: Record<string, string>; at: string[] } {
  let c = newCampaign("x");
  const ids: Record<string, string> = {}, at: string[] = [];
  for (const [name, kind] of Object.entries(people)) ({ campaign: c, id: ids[name]! } = addEntity(c, kind, name));
  scenes.forEach((text, i) => {
    let id = c.chapters[0]!.sceneIds[i];
    if (!id) ({ campaign: c, id } = addScene(c, c.chapters[0]!.id));
    at.push(id);
    const content = text.split(" ").map((w): Node => (w[0] === "@" ? { type: "mention", attrs: { id: ids[w.slice(1)], label: w.slice(1) } } : { type: "text", text: `${w} ` }));
    if (text) c = editScene(c, id, { body: { type: "doc", content: [{ type: "paragraph", content }] } });
  });
  return { c, ids, at };
}
const types = (c: Campaign) => nextSteps(c).map((s) => s.type);

describe("What's next", () => {
  it("has nothing to say about a new campaign", () => expect(nextSteps(newCampaign("x"))).toEqual([]));

  it("asks about a name that is written again and again", () => {
    const { c } = make(["to Skarv and Skarv and Skarv"]);
    expect(nextSteps(c)).toEqual([{ id: "name:skarv", type: "name", name: "Skarv", times: 3 }]);
  });

  it("asks what someone wants who is in two scenes and has nothing written", () => {
    const { c, ids } = make(["see @nils", "met @nils", ""], { nils: "person", tower: "place" });
    expect(nextSteps(c)).toEqual([{ id: `wants:${ids["nils"]}`, type: "wants", entity: ids["nils"], scenes: 2 }]);
    expect(nextSteps(editEntity(c, ids["nils"]!, { note: "Money" }))).toEqual([]);
    expect(nextSteps(editEntity(c, ids["nils"]!, { asks: ["What does he want?"] }))).toEqual([]);
    expect(types(make(["see @nils", ""], { nils: "person", tower: "place" }).c)).toEqual([]);
  });

  it("finds a clue no one can find", () => {
    const { c, ids } = make(["a", ""], { oil: "clue" });
    expect(nextSteps(c)).toEqual([{ id: `unfound:${ids["oil"]}`, type: "unfound", entity: ids["oil"] }]);
    expect(types(make(["the @oil", ""], { oil: "clue" }).c)).toEqual([]);
    // Written without a link, it can be found just as well.
    expect(types(make(["There is Oil on the floor", ""], { oil: "clue" }).c)).toEqual([]);
    expect(types(make(["The water boils", ""], { oil: "clue" }).c)).toEqual(["unfound"]);
  });

  it("finds a scene nothing leads to, once the story has arrows", () => {
    const { c, at } = make(["", "", ""]);
    expect(nextSteps(c)).toEqual([]);
    const some = addLink(c, at[0]!, at[1]!);
    expect(nextSteps(some)).toEqual([{ id: `unreached:${at[2]}`, type: "unreached", scene: at[2] }]);
    expect(nextSteps(addLink(some, at[1]!, at[2]!))).toEqual([]);
  });

  it("misses people and places once there is a story", () => {
    expect(types(make(["a", ""]).c)).toEqual([]);
    // A name that is asked about may be the very one.
    expect(types(make(["to Skarv and Skarv", "and Skarv"]).c)).toEqual(["name"]);
    expect(types(make(["a", "b"]).c)).toEqual(["nobody", "nowhere"]);
    expect(types(make(["a", "b"], { nils: "person" }).c)).toEqual(["nowhere"]);
  });

  it("says at most three things, and no kind twice", () => {
    const { c, at } = make(["to Skarv and Skarv and Skarv with @nils", "see @nils and @eva", "see @eva", "x"], { nils: "person", eva: "person", oil: "clue" });
    expect(types(addLink(c, at[0]!, at[1]!))).toEqual(["name", "wants", "unfound"]);
  });

  it("never brings back what was dismissed, and goes on to the next", () => {
    const { c, ids } = make(["see @nils and @eva", "see @nils and @eva"], { nils: "person", eva: "person", tower: "place" });
    const [first] = nextSteps(c);
    expect(first).toMatchObject({ entity: ids["nils"] });
    const once = hush(c, first!.id);
    expect(nextSteps(once)).toMatchObject([{ entity: ids["eva"] }]);
    expect(hush(once, first!.id)).toBe(once);
    expect(nextSteps(hush(c, "*"))).toEqual([]);
  });

  it("is quick in a very large campaign", () => {
    const { c } = make(Array.from({ length: 300 }, (_, i) => `They walk to Skarv with Nils Berg again and again number ${i} `.repeat(38)));
    nextSteps(c);
    const began = performance.now();
    nextSteps(c);
    expect(performance.now() - began).toBeLessThan(150);
  });
});

describe("prompts", () => {
  it("go one by one, or all at once", () => {
    const { c, ids, at } = make(["a"], { nils: "person" });
    const asked = editEntity(editScene(c, at[0]!, { asks: ["Who?", "Why?"] }), ids["nils"]!, { asks: ["What?"] });
    expect(dropAsk(asked, { scene: at[0]! }, 0).scenes[at[0]!]!.asks).toEqual(["Why?"]);
    expect(dropAsk(asked, { scene: at[0]! }).scenes[at[0]!]).not.toHaveProperty("asks");
    expect(dropAsk(asked, { entity: ids["nils"]! }, 0).entities[ids["nils"]!]).not.toHaveProperty("asks");
    expect(dropAsk(c, { scene: at[0]! })).toBe(c);
  });
});
