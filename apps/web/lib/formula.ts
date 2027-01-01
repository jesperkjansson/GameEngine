import { nameOf, type Fault, type Fn, type Names, type Problem, type Sheet } from "@gme/rules";
import { tr } from "./rulesWords";

/** Formulas as they're written on the page: names offered, and mistakes in words. */

const FUNCTIONS: Fn[] = ["least", "most", "up", "down", "highest", "lowest", "sum", "count", "if", "given"];
const MOST_WORDS = 5, MOST_OFFERED = 8;

/** What could be meant by the last words. Names may have spaces, so as many words as match are taken. */
export const suggestNames = (names: Names, valueOf: (id: string) => string) => (before: string) => {
  const all = [...names.map((n) => ({ text: n.name, note: valueOf(n.id) })), ...FUNCTIONS.map((fn) => ({ text: `${fn}(`, note: tr(`fn.${fn}`) }))];
  const starts = [...before.matchAll(/(?<![\p{L}\p{M}\p{N}_'])[\p{L}_]/gu)].map((m) => m.index).slice(-MOST_WORDS);
  for (const from of starts) {
    const sought = before.slice(from).toLowerCase(), options = all.filter((o) => o.text.toLowerCase().startsWith(sought));
    if (options.some((o) => o.text.toLowerCase() === sought)) return { from: before.length, options: [] };
    if (options.length) return { from, options: options.slice(0, MOST_OFFERED) };
  }
  // No name begins so, but one may have such a word in it.
  const from = starts.at(-1), sought = from === undefined ? "" : before.slice(from).toLowerCase();
  const inside = sought && !/[^\p{L}\p{M}\p{N}_']/u.test(sought) ? all.filter((o) => o.text.toLowerCase().includes(` ${sought}`)) : [];
  return { from: inside.length ? from! : before.length, options: inside.slice(0, MOST_OFFERED) };
};

export function problemWords(p: Problem): string {
  switch (p.type) {
    case "unknown": return `${tr("fault.unknown", { word: p.word })}${p.like ? ` ${tr("fault.like", { like: p.like })}` : ""}`;
    case "unexpected": return tr("fault.unexpected", { word: p.word });
    case "arguments": return tr("fault.arguments", { fn: p.fn, how: tr(`fn.${p.fn}`) });
    case "unfinished": case "bracket": return tr(`fault.${p.type}`);
    default: return tr("fault.long");
  }
}
export function faultWords(f: Fault, sheet: Sheet | null): string {
  switch (f.type) {
    case "formula": return problemWords(f.problem);
    case "circle": return tr("fault.circle", { path: f.path.join(", ") });
    case "twice": return tr("fault.twice");
    default: return tr(`fault.${f.type}`, { name: sheet ? nameOf(sheet, f.id) : f.id });
  }
}
