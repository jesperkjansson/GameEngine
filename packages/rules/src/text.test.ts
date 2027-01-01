import { expect, it } from "vitest";
import { blank } from "./blank";
import { setValue } from "./sheet";
import { sheetLines } from "./text";
import { small, sheetWith } from "./testing";

it("says a sheet in words", () => {
  const sheet = small().sheets[0]!;
  const values = { ...blank(sheet), might: 14, luck: 1, story: "Born at sea.\nNever learned to swim.", trained: 1, wounds: [0, 2] };
  expect(sheetLines(sheet, values)).toEqual([
    { title: "Main", lines: ["Double bonus: +4", "Might: 14", "Bonus: 2", "Luck: Good (1)", "Story: Born at sea.\nNever learned to swim.", "Trained: Yes", "Wounds: Arm, Head", "Health: 5 of 7", "Mood: +2", "Doom: 0 of 6"] },
    { title: "Things", lines: ["Gear: Rope, 3, 8", "Load: 3"] },
  ]);
});
it("leaves out what nobody has written, and has a dash for what can't be worked out", () => {
  const sheet = sheetWith({ id: "a", name: "Notes", type: "text" }, { id: "b", name: "Odd", type: "worked", formula: "1/0" }, { id: "c", name: "Gear", type: "list", parts: [] }, { id: "d", name: "Wounds", type: "choice", many: true, options: ["Arm"] });
  expect(sheetLines(sheet, {})).toEqual([{ title: "", lines: ["Odd: –"] }]);
  expect(sheetLines(sheetWith({ id: "a", name: "Notes", type: "text" }), setValue({}, "a", "  "))).toEqual([]);
});

it("says what stands between two boxes", () => {
  const sheet = sheetWith({ id: "vow", name: "Vow", type: "track", most: "40", each: 4 });
  const said = (vow: number) => sheetLines(sheet, { vow })[0]!.lines[0];
  expect([said(0), said(8), said(9)]).toEqual(["Vow: 0 of 10", "Vow: 2 of 10", "Vow: 2 of 10, and 1 of 4 in the next"]);
});
