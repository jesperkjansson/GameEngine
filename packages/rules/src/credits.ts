import type { Rules, RulesCredit } from "./format";
import fate from "./sets/fate.json";

/** Everyone whose rules these are. Apart from the rest, as it brings every rule set with it. */
export const CREDITS: RulesCredit[] = ([fate] as unknown as Rules[]).flatMap((r) => r.credits);
