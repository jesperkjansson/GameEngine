import type { Style } from "@gme/styles";

type Point = { x: number; y: number };
const r = (n: number) => Math.round(n * 10) / 10;
const path = (points: Point[]) => `M${points.map((p) => `${r(p.x)} ${r(p.y)}`).join("L")}`;
/** How far a line goes straight out from a card before it turns back. */
const OUT = 24;

/** A line from the right side of one card to the left side of another, as the style would draw it. */
export function line(from: Point, to: Point, style: Style): { d: string; mid: Point } {
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const behind = to.x - from.x < OUT * 2;
  if (style.corner.kind === "stepped" || style.corner.kind === "cut") {
    const turns = behind
      ? [{ x: from.x + OUT, y: from.y }, { x: from.x + OUT, y: mid.y }, { x: to.x - OUT, y: mid.y }, { x: to.x - OUT, y: to.y }]
      : [{ x: mid.x, y: from.y }, { x: mid.x, y: to.y }];
    return { d: path([from, ...turns, to]), mid };
  }
  const pull = Math.max(Math.abs(to.x - from.x) / 2, OUT * (behind ? 4 : 1));
  const a = { x: from.x + pull, y: from.y }, b = { x: to.x - pull, y: to.y };
  const length = Math.hypot(to.x - from.x, to.y - from.y) + pull;
  const count = Math.min(48, Math.max(12, Math.round(length / 12)));
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count, u = 1 - t;
    const on = (p: "x" | "y") => u ** 3 * from[p] + 3 * u * u * t * a[p] + 3 * u * t * t * b[p] + t ** 3 * to[p];
    // Nothing strays at the ends, where the line meets a card.
    const along = (t * length) / 38, stray = (style.line.wobble / 2) * Math.min(1, 8 * t * u);
    return { x: on("x") + stray * 0.5 * Math.sin(along * 1.7 + from.y), y: on("y") + stray * Math.sin(along + from.x) };
  });
  return { d: path(points), mid };
}
