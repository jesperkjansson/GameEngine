import { parseStyle, type Style } from "./style";

/** One that comes with the engine. Held to the same as a stranger's. */
export function ownStyle(data: unknown): Style {
  const r = parseStyle(data);
  if (!r.ok) throw new Error(r.reason);
  return r.style;
}
