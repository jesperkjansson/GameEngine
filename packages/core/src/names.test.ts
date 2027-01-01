import { describe, expect, it } from "vitest";
import { newCampaign, type Campaign, type Node } from "./campaign";
import { linkName, namesIn } from "./names";
import { addEntity, addScene, editEntity, editScene } from "./ops";
import { mentionsIn, plain } from "./text";

const p = (text: string): Node => ({ type: "paragraph", content: [{ type: "text", text }] });
/** A scene for each text. */
function story(...texts: (string | Node[])[]): Campaign {
  let c = newCampaign("x");
  texts.forEach((text, i) => {
    let id = c.chapters[0]!.sceneIds[i];
    if (!id) ({ campaign: c, id } = addScene(c, c.chapters[0]!.id));
    c = editScene(c, id, { body: { type: "doc", content: typeof text === "string" ? text.split("\n").map(p) : text } });
  });
  return c;
}
const bodies = (c: Campaign) => c.chapters[0]!.sceneIds.map((id) => c.scenes[id]!.body);
const names = (...texts: (string | Node[])[]) => namesIn(story(...texts)).map((n) => n.name);

describe("names found in the text", () => {
  it("are written three times, and not only first in a sentence", () => {
    const c = story("They sail to Saltholm. In Saltholm it rains.", "People leave Saltholm at night. People talk. People wait.");
    expect(namesIn(c)).toEqual([{ name: "Saltholm", times: 3 }]);
  });
  it("count where they start a sentence too, once they're known", () => {
    expect(namesIn(story("He met Olav. Olav left. Then Olav ran."))).toEqual([]);
    expect(namesIn(story("He met Olav, and Olav left. Olav ran."))).toEqual([{ name: "Olav", times: 3 }]);
    expect(namesIn(story("He met Olav, and Olav left.\nOlav ran. “Olav!” Then Olav fell."))).toEqual([{ name: "Olav", times: 5 }]);
  });
  it("can be of several words", () => expect(names("met Olav Berg", "saw Olav Berg", "with Olav Berg")).toEqual(["Olav Berg"]));
  it("can have letters from any language, and an ending", () => expect(names("to Åland, from Åland’s harbour, by Åland's ships")).toEqual(["Åland"]));
  it("aren't days, months, I, titles alone or shouting", () => {
    expect(names("on Monday I saw, on Monday I'm sure, on Monday I left, in May, in May, in May, said Mrs, and Mrs, and Mrs, then STOP and STOP and STOP")).toEqual([]);
  });
  it("aren't anyone who is already in the story, nor a part of their name", () => {
    const c = story("saw Ingrid, met Ingrid, left Ingrid, with ingrid moe");
    expect(namesIn(addEntity(c, "person", "Ingrid Moe").campaign)).toEqual([]);
  });
  it("are found in notes and summaries, and the most used comes first", () => {
    let c = story("to Skarv, past Skarv, from Skarv, by Nils, with Nils, for Nils");
    c = editScene(c, c.chapters[0]!.sceneIds[0]!, { summary: "All about Nils" });
    expect(namesIn(c)).toEqual([{ name: "Nils", times: 4 }, { name: "Skarv", times: 3 }]);
  });
});

describe("linkName", () => {
  it("links every place the name is written, whole words only", () => {
    const { campaign, id } = linkName(story("To Saltholm.", "Saltholmers of Saltholm's harbour."), "place", "Saltholm");
    expect(campaign.entities[id]).toMatchObject({ kind: "place", name: "Saltholm" });
    expect(bodies(campaign).map(mentionsIn)).toEqual([[id], [id]]);
    expect(plain(bodies(campaign)[1]!, campaign.entities)).toBe("Saltholmers of Saltholm's harbour.");
  });
  it("leaves longer names alone", () => {
    const { campaign, id } = linkName(story("To York. She left New York. New York is far from York. In York's streets, Near York."), "place", "York");
    const words = bodies(campaign)[0]!.content[0]!.content!.map((n) => (n.type === "mention" ? "@" : n.text)).join("");
    expect(mentionsIn(bodies(campaign)[0]!)).toEqual([id]);
    expect(words).toBe("To @. She left New York. New York is far from @. In @'s streets, Near York.");
  });
  it("links inside secrets and lists, and keeps how it was written", () => {
    const bold: Node = { type: "paragraph", content: [{ type: "text", text: "see Skarv now", marks: [{ type: "bold" }] }] };
    const { campaign, id } = linkName(story([{ type: "secret", content: [bold] }]), "place", "Skarv");
    expect(bodies(campaign)[0]!.content[0]!.content![0]!.content).toEqual([
      { type: "text", text: "see ", marks: [{ type: "bold" }] },
      { type: "mention", attrs: { id, label: "Skarv" }, marks: [{ type: "bold" }] },
      { type: "text", text: " now", marks: [{ type: "bold" }] },
    ]);
  });
  it("links in what is written about others, and takes odd names as they are", () => {
    const made = addEntity(story("x"), "person", "Nils");
    const c = editEntity(made.campaign, made.id, { body: { type: "doc", content: [p("Owes A.B (c) money")] } });
    const r = linkName(c, "person", "A.B (c)");
    expect(mentionsIn(r.campaign.entities[made.id]!.body)).toEqual([r.id]);
  });
});
