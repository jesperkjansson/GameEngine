import { expect, it } from "vitest";
import { paper, pixel } from "@gme/styles";
import { line } from "./line";

const from = { x: 0, y: 0 }, to = { x: 200, y: 100 };
const points = (d: string) => d.slice(1).split("L").map((p) => p.split(" ").map(Number) as [number, number]);

it("starts at one card, ends at the other, and has its words halfway", () => {
  for (const style of [paper, pixel]) {
    const { d, mid } = line(from, to, style), all = points(d);
    expect(all[0]).toEqual([0, 0]);
    expect(all.at(-1)).toEqual([200, 100]);
    expect(mid).toEqual({ x: 100, y: 50 });
  }
});
it("goes straight and turns corners in a style that steps", () => {
  const all = points(line(from, to, pixel).d);
  for (let i = 1; i < all.length; i++) expect(all[i]![0] === all[i - 1]![0] || all[i]![1] === all[i - 1]![1]).toBe(true);
});
it("goes around when the next card is behind", () => {
  const all = points(line({ x: 200, y: 0 }, { x: 0, y: 100 }, pixel).d);
  expect(Math.max(...all.map((p) => p[0]))).toBeGreaterThan(200);
  expect(Math.min(...all.map((p) => p[0]))).toBeLessThan(0);
});
it("strays a little in a style drawn by hand, and only there", () => {
  const ruled = { ...paper, line: { width: 1.5, wobble: 0 } };
  const a = points(line(from, to, paper).d), b = points(line(from, to, ruled).d);
  const far = a.map((p, i) => Math.hypot(p[0] - b[i]![0], p[1] - b[i]![1]));
  expect(Math.max(...far)).toBeGreaterThan(0.3);
  expect(Math.max(...far)).toBeLessThan(4);
});
