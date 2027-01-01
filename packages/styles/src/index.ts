import paperData from "./paper/style.json";
import pixelData from "./pixel/style.json";
import { parseStyle, type Style } from "./style";

export * from "./style";
export * from "./css";
export * from "./contrast";

function own(data: unknown): Style {
  const r = parseStyle(data);
  if (!r.ok) throw new Error(r.reason);
  return r.style;
}

export const paper = own(paperData);
export const pixel = own(pixelData);
/** The styles that come with the engine, blank paper first. */
export const STYLES: Style[] = [paper, pixel];
/** A campaign can name a style this copy of the engine doesn't have: blank paper, then. */
export const styleById = (id: string): Style => STYLES.find((s) => s.id === id) ?? paper;
