import type { Rules, RulesCredit } from "./format";
import blades from "./sets/blades.json";
import fate from "./sets/fate.json";
import fifth from "./sets/fifth.json";
import ironsworn from "./sets/ironsworn.json";
import starforged from "./sets/starforged.json";

/** Everyone whose rules these are. Apart from the rest, as it brings every rule set with it. */
export const CREDITS: RulesCredit[] = ([fate, ironsworn, starforged, blades, fifth] as unknown as Rules[]).flatMap((r) => r.credits);
