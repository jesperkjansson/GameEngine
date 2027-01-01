import { fill } from "./i18n";
import en from "./messages/rules.en.json";

export type RulesKey = keyof typeof en;
/** `t` for everything about rules, sheets and dice. These words come with those pages, and weigh nothing elsewhere. */
export const tr = (key: RulesKey, vars?: Record<string, string | number>): string => fill(en[key], vars);
