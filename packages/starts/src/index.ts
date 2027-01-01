import type { Method } from "./method";
import acts from "./methods/acts.json";
import evening from "./methods/evening.json";
import mystery from "./methods/mystery.json";
import villain from "./methods/villain.json";

export { examplesOf, parseMethod, type Method, type Slot } from "./method";
export { build, lead, sketch, split, type Answers, type Sketch, type Spot } from "./story";
export { KINDS_OF_STORY, loadTable, parseTable, roll, rollAll, slotOf, type Roll, type Table, type TableCredit } from "./table";

/** Read by `parseMethod` in the tests, so the page doesn't have to. */
export const METHODS = [evening, villain, mystery, acts] as Method[];
