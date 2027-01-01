import type { Rules } from "./format";

/** The games that come with the engine. Here is what their cards say; the rest is fetched when one is chosen. */
const FILES = {
  fate: () => import("./sets/fate.json"),
  ironsworn: () => import("./sets/ironsworn.json"),
  starforged: () => import("./sets/starforged.json"),
  blades: () => import("./sets/blades.json"),
  fifth: () => import("./sets/fifth.json"),
  empty: () => import("./sets/empty.json"),
};
export type SetId = keyof typeof FILES;
export const SETS: { id: SetId; name: string; about: string; licence: string; by: string }[] = [
  { id: "fate", name: "Fate Condensed", about: "People who get things done, and the trouble that follows. Short rules for any world, where what is true about someone matters as much as what they can do.", licence: "CC BY 3.0", by: "Evil Hat Productions, LLC" },
  { id: "ironsworn", name: "Ironsworn", about: "Vows sworn on iron, in a harsh land of few people. You play to see what it costs to keep them: with a group, in two, or alone.", licence: "CC BY 4.0", by: "Shawn Tomkin" },
  { id: "starforged", name: "Starforged", about: "The same vows among the stars, where people have fled to a galaxy they don't know. Ships, settlements, and things better left alone.", licence: "CC BY 4.0", by: "Shawn Tomkin" },
  { id: "blades", name: "Blades in the Dark (SRD)", about: "Daring scoundrels, risky scores, and the trouble that comes after. A sheet for each character, and one for their crew.", licence: "CC BY 3.0", by: "John Harper, One Seven Design" },
  { id: "fifth", name: "Fifth edition (SRD 5.2.1)", about: "Heroes who go from village trouble to saving worlds. The best-known rules there are, with classes, spells and a twenty-sided die.", licence: "CC BY 4.0", by: "Wizards of the Coast LLC" },
  { id: "empty", name: "Empty sheet", about: "Any dice and a sheet with nothing on it yet. Make it into the game you play.", licence: "CC0 1.0", by: "The Game Master engine" },
];

/** A copy to call one's own. Our own files are held to the format by tests, so they aren't read a second time here. */
export const loadSet = async (id: SetId): Promise<Rules> => structuredClone((await FILES[id]()).default as unknown as Rules);
