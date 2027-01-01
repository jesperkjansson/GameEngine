import type { Rules } from "./format";

/** The games that come with the engine. Here is what their cards say; the rest is fetched when one is chosen. */
const FILES = {
  fate: () => import("./sets/fate.json"),
  empty: () => import("./sets/empty.json"),
};
export type SetId = keyof typeof FILES;
export const SETS: { id: SetId; name: string; about: string; licence: string; by: string }[] = [
  { id: "fate", name: "Fate Condensed", about: "People who get things done, and the trouble that follows. Short rules for any world, where what is true about someone matters as much as what they can do.", licence: "CC BY 3.0", by: "Evil Hat Productions, LLC" },
  { id: "empty", name: "Empty sheet", about: "Any dice and a sheet with nothing on it yet. Make it into the game you play.", licence: "CC0 1.0", by: "The Game Master engine" },
];

/** A copy to call one's own. Our own files are held to the format by tests, so they aren't read a second time here. */
export const loadSet = async (id: SetId): Promise<Rules> => structuredClone((await FILES[id]()).default as unknown as Rules);
