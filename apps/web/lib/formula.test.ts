import { expect, it } from "vitest";
import { faultWords, problemWords, suggestNames } from "./formula";

const names = ["Strength", "Stealth", "Stealth, trained", "Animal Handling", "Level"].map((name, i) => ({ id: `p${i}`, name }));
const at = (before: string) => { const { from, options } = suggestNames(names, () => "3")(before); return [from, ...options.map((o) => o.text)]; };

it("offers names and functions that begin like what's being written", () => {
  expect(at("1 + st")).toEqual([4, "Strength", "Stealth", "Stealth, trained"]);
  expect(at("do")).toEqual([0, "down("]);
  expect(at("2 * animal ha")).toEqual([4, "Animal Handling"]);
  expect(at("(hand")).toEqual([1, "Animal Handling"]);
  expect(suggestNames(names, () => "3")("lev").options).toEqual([{ text: "Level", note: "3" }, { text: "least(", note: "the least of them" }].slice(0, 1));
});
it("is quiet when there is nothing to offer", () => {
  for (const text of ["", "1 + ", "12", "zzz", "Level", "Strength + Level"]) expect(at(text)).toHaveLength(1);
});
it("says what's wrong in words", () => {
  expect(problemWords({ type: "unknown", word: "Strenght", like: "Strength" })).toBe("There is nothing called “Strenght”. Did you mean Strength?");
  expect(problemWords({ type: "unfinished" })).toBe("It isn't finished.");
  expect(problemWords({ type: "arguments", fn: "if" })).toBe("if needs something else between its brackets: if(this, then, otherwise).");
  expect(faultWords({ type: "circle", sheet: "Hero", path: ["A", "B", "A"] }, null)).toBe("It leads back to itself: A, B, A.");
});
