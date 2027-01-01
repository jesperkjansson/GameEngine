import type { Id } from "@gme/core";

/** The scene that was just made, whose title should be ready to write in when it opens. */
let fresh: Id | null = null;
export const markFresh = (id: Id) => void (fresh = id);
export function takeFresh(id: Id): boolean {
  const is = fresh === id;
  if (is) fresh = null;
  return is;
}
