import type { Cell, Part, Rules } from "./format";

/** A small made-up game with one of everything. */
export const small = (): Rules => ({
  format: "gme-rules", version: 1, id: "small", name: "Small game", about: "For tests.", licence: "CC0",
  credits: [{ what: "All of it", author: "Nobody", source: "https://example.com", licence: "CC0" }],
  sheets: [{
    id: "hero", name: "Hero",
    sections: [
      { id: "main", title: "Main", parts: [
        { id: "double", name: "Double bonus", type: "worked", formula: "{bonus} * 2", signed: true },
        { id: "might", name: "Might", type: "number", least: 1, most: "20", start: 10 },
        { id: "bonus", name: "Bonus", type: "worked", formula: "down(({might} - 10) / 2)" },
        { id: "luck", name: "Luck", type: "number", words: { "-1": "Poor", "0": "Plain", "1": "Good" } },
        { id: "story", name: "Story", type: "text", long: true },
        { id: "trained", name: "Trained", type: "choice", options: ["No", "Yes", "Expert"] },
        { id: "wounds", name: "Wounds", type: "choice", many: true, options: ["Arm", "Leg", "Head"] },
        { id: "health", name: "Health", type: "track", most: "5 + {bonus}", start: 5 },
        { id: "mood", name: "Mood", type: "track", least: -6, most: "10 - count({wounds})", look: "line", start: 2 },
        { id: "doom", name: "Doom", type: "clock", most: 6 },
      ] },
      { id: "things", title: "Things", parts: [
        { id: "gear", name: "Gear", type: "list", parts: [
          { id: "what", name: "What", type: "text" },
          { id: "weight", name: "Weight", type: "number", start: 1 },
          { id: "each", name: "Each", type: "worked", formula: "{gear.weight} * 2 + {bonus}" },
        ], start: [{ what: "Rope", weight: 3 }] },
        { id: "load", name: "Load", type: "worked", formula: "sum({gear.weight})" },
        { id: "test", name: "Test", type: "roll", roll: {
          with: ["might", "gear.each"],
          ask: [{ id: "extra", name: "Extra", type: "number", start: 0 }, { id: "aim", name: "Aim for", type: "number" }],
          dice: [{ id: "pool", count: "1", sides: 20 }],
          total: "sum({pool}) + {it} + {extra}",
          results: [{ when: "given({aim}) and {total} >= {aim}", name: "Made it", kind: "good" }, { when: "given({aim})", name: "Missed", kind: "bad" }],
          notes: [{ when: "sum({pool}) = 20", name: "A natural 20" }],
        } },
      ] },
    ],
  }],
});

/** The same game with something changed. */
export function changed(fn: (rules: Rules) => void): Rules {
  const rules = small();
  fn(rules);
  return rules;
}
export const part = <T extends Part["type"]>(rules: Rules, id: string, type?: T) => rules.sheets[0]!.sections.flatMap((s) => s.parts).find((p) => p.id === id && (!type || p.type === type)) as Extract<Part, { type: T }>;
export const sheetWith = (...parts: Part[]) => ({ id: "s", name: "S", sections: [{ id: "one", title: "", parts }] });
export type { Cell };
