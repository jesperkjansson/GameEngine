import data from "./paper/style.json";
import { ownStyle } from "./own";

/** Blank paper, for pages that need no other style. Import it from "@gme/styles/paper" and the rest isn't loaded. */
export const paper = ownStyle(data);
