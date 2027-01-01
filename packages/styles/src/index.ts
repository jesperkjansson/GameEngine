import pixelData from "./pixel/style.json";
import mapData from "./map/style.json";
import starData from "./star/style.json";
import caseData from "./case/style.json";
import vigilData from "./vigil/style.json";
import planData from "./plan/style.json";
import terminalData from "./terminal/style.json";
import pictureData from "./picture/style.json";
import { ownStyle } from "./own";
import { paper } from "./paper";
import type { Style } from "./style";

export * from "./style";
export * from "./css";
export * from "./contrast";
export { paper };

export const pixel = ownStyle(pixelData);
/** The styles that come with the engine, blank paper first. */
export const STYLES: Style[] = [paper, pixel, ownStyle(mapData), ownStyle(starData), ownStyle(caseData), ownStyle(vigilData), ownStyle(planData), ownStyle(terminalData), ownStyle(pictureData)];
/** A campaign can name a style this copy of the engine doesn't have: blank paper, then. */
export const styleById = (id: string): Style => STYLES.find((s) => s.id === id) ?? paper;
