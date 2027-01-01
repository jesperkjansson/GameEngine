import { addEntity, addIdea, addLink, addScene, editEntity, editScene, newCampaign, renameChapter, addChapter, type Campaign, type Node } from "@gme/core";

const t = (text: string): Node => ({ type: "text", text });
const p = (...content: Node[]): Node => ({ type: "paragraph", content });

/** Six scenes in two chapters, with people, arrows, a secret and an idea. */
export function sample(): Campaign & { ids: Record<string, string> } {
  let c = { ...newCampaign("The Skarv light"), id: "skarv" };
  const ids: Record<string, string> = {};
  const person = (key: string, kind: "person" | "place" | "clue", name: string, note: string) => {
    const r = addEntity(c, kind, name);
    ids[key] = r.id;
    c = editEntity(r.campaign, r.id, { note });
  };
  person("ingrid", "person", "Ingrid Moe", "Keeper of the light");
  person("nils", "person", "Nils Sjögren", "Ferries people who don't ask questions");
  person("tower", "place", "The lighthouse", "Dark for three nights");
  person("oil", "clue", "The full oil can", "Nobody forgot to fill the lamp");
  const at = (key: string): Node => ({ type: "mention", attrs: { id: ids[key], label: c.entities[ids[key]!]!.name } });
  c = renameChapter(c, c.chapters[0]!.id, "The storm");
  c = addChapter(c, "After the storm");
  ids["ashore"] = c.chapters[0]!.sceneIds[0]!;
  const scene = (key: string, chapter: number, title: string, summary: string, x: number, y: number, ...content: Node[]) => {
    if (!ids[key]) {
      const r = addScene(c, c.chapters[chapter]!.id);
      ids[key] = r.id;
      c = r.campaign;
    }
    c = editScene(c, ids[key]!, { title, summary, at: { x, y }, ...(content.length ? { body: { type: "doc", content } } : {}) });
  };
  scene("ashore", 0, "Washed ashore", "The boat is gone, and no light shows the way.", 0, 120,
    p(t("You wake with sand in your mouth. Somewhere above the beach stands "), at("tower"), t(", and it's dark.")),
    p(t("A lantern swings closer. "), at("nils"), t(" asks who you are before he asks if you're hurt.")),
    { type: "secret", content: [p(t("He saw the boat go down, and waited.")) ] });
  scene("dark", 0, "The dark tower", "Someone is awake upstairs.", 340, 0, p(at("ingrid"), t(" has barred the door.")), p(at("oil"), t(" stands by the stairs.")));
  scene("tide", 0, "Low tide", "What the sea has left behind.", 340, 240);
  scene("lamp", 0, "The lamp room", "Why the light went out.", 680, 0, p(at("ingrid"), t(" tells the truth, if they let her.")), { type: "secret", content: [p(t("She put it out herself."))] });
  scene("boat", 1, "Nils's boathouse", "Crates that don't belong to him.", 680, 240, p(at("nils"), t(" isn't home.")));
  scene("light", 1, "Light again", "Who is it lit for?", 1020, 120);
  const way = (from: string, to: string, when = "") => void (c = addLink(c, ids[from]!, ids[to]!, when));
  way("ashore", "dark", "up the path"); way("ashore", "tide", "if they search the beach"); way("dark", "lamp", "if Ingrid trusts them"); way("tide", "boat"); way("lamp", "light"); way("boat", "light", "at dawn");
  c = addIdea(c, "The bell that rings twice");
  return Object.assign(c, { ids });
}
