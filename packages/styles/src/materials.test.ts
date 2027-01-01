import { globSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { CUTS } from "./testing";

const folder = join(import.meta.dirname, "../materials/table");
const read = (file: string) => PNG.sync.read(readFileSync(join(folder, file)));
type Png = ReturnType<typeof read>;
const at = ({ data, width }: Png, x: number, y: number) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
const apart = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0);

/** How much each column of the middle differs from the next, the last one from the first. */
function steps(png: Png, cut: number, standing: boolean): number[] {
  const size = (standing ? png.width : png.height) - cut * 2, other = (standing ? png.height : png.width) - cut * 2;
  const point = (a: number, b: number) => (standing ? at(png, cut + a, cut + b) : at(png, cut + b, cut + a));
  return Array.from({ length: size }, (_, a) => Array.from({ length: other }, (_, b) => apart(point(a, b), point((a + 1) % size, b))).reduce((x, y) => x + y, 0) / other);
}

it("is light to load", () => {
  const files = globSync(`${folder}/**/*.png`);
  expect(files).toHaveLength(Object.keys(CUTS).length * 2 + 1);
  expect(files.reduce((sum, f) => sum + statSync(f).size, 0)).toBeLessThan(60_000);
});

describe.each(["day", "night"])("by %s", (when) => {
  it.each(Object.entries(CUTS))("%s meets itself without a seam", (name, cut) => {
    const png = read(`${when}/${name}.png`);
    // The dither's pattern is four pixels wide.
    expect([(png.width - cut * 2) % 4, (png.height - cut * 2) % 4]).toEqual([0, 0]);
    for (const standing of [true, false]) {
      // The lines between planks are meant to be seen.
      if (name === "wood" && !standing) continue;
      const all = steps(png, cut, standing), seam = all.pop()!;
      expect(seam).toBeLessThanOrEqual(Math.max(...all) * 1.15);
    }
  });
  it.each(Object.entries(CUTS).filter(([, cut]) => cut))("%s is whole but for its very edge", (name, cut) => {
    const png = read(`${when}/${name}.png`);
    for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) {
      const edge = Math.min(x, y, png.width - 1 - x, png.height - 1 - y);
      if (edge > 1) expect(at(png, x, y)[3], `${x}, ${y}`).toBe(255);
    }
    expect(at(png, 0, 0)[3]).toBe(0);
    expect(cut).toBeGreaterThan(2);
  });
});
