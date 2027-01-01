import { createContext, useContext } from "react";
import type { Campaign } from "@gme/core";
import type { Rules, Sheet, Shown, Values } from "@gme/rules";

/** What everything in "Change the sheet" works on. */
export type Editing = {
  rules: Rules;
  sheet: Sheet;
  values: Values;
  shown: Shown;
  /** Whose sheet is looked at, for the answers beside the formulas. */
  who: string;
  /** Changes the rules, if they still work after it. Otherwise nothing is changed, and it says why. `merge`: what is written quickly in one place is one step to undo. */
  change: (fn: (r: Rules) => Rules, merge?: string) => string | null;
  /** The same for something in the campaign that goes along with the rules, or may leave a gap in them. */
  campaign: (fn: (c: Campaign) => Campaign, merge?: string) => void;
};
export const EditingContext = createContext<Editing | null>(null);
export const useEditing = () => useContext(EditingContext)!;
