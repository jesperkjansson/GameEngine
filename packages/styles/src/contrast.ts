import { coloursOf, type Colours, type Style } from "./style";

function channels(hex: string): number[] {
  const full = hex.length === 4 ? [...hex.slice(1)].map((ch) => ch + ch).join("") : hex.slice(1);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
}

function light(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** How far apart two colours are in lightness: 1 is the same, 21 is black on white. */
export function contrast(a: string, b: string): number {
  const [low, high] = [light(a), light(b)].toSorted((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

/** What can't be read well enough: words need 4.5, frames need 3 (WCAG 2.2, AA). */
export function problems(s: Style): { pair: string; ratio: number }[] {
  const day = coloursOf(s), night = coloursOf(s, true);
  return [
    ...within(day.paper, ""),
    ...(s.table ? within(day.table, ", on the table") : []),
    ...(s.night ? [...within(night.paper, ", by night"), ...within(night.table, ", on the table by night")] : []),
  ];
}

function within(c: Colours, where: string): { pair: string; ratio: number }[] {
  const pairs: [string, string, string, number][] = [
    ...(["ink", "soft", "secret"] as const).flatMap((word) =>
      (["ground", "sheet"] as const).map((on): [string, string, string, number] => [`${word} on ${on}`, c[word], c[on], 4.5]),
    ),
    ["onMark on mark", c.onMark, c.mark, 4.5],
    ["line on ground", c.line, c.ground, 3],
    ["line on sheet", c.line, c.sheet, 3],
    ["mark on ground", c.mark, c.ground, 3],
  ];
  return pairs.map(([pair, a, b, least]) => ({ pair, ratio: contrast(a, b), least })).filter((p) => p.ratio < p.least).map(({ pair, ratio }) => ({ pair: pair + where, ratio }));
}
