import type { Style } from "./style";

type Vars = Record<`--gme-${string}`, string>;

const full = (hex: string) => (hex.length === 4 ? `#${[...hex.slice(1)].map((ch) => ch + ch).join("")}` : hex);
const px = (n: number) => `${Math.round(n * 100) / 100}px`;
const far = (n: number) => `calc(100% - ${px(n)})`;

/** The outline of one corner, top left, from the left side to the top. */
function corner({ corner: { kind, size }, line }: Style): [number, number][] {
  if (kind === "cut") return [[0, size], [size, 0]];
  const steps = Math.max(1, Math.round(size / line.width)), u = size / steps;
  return Array.from({ length: steps }, (_, i): [number, number][] => [[i * u, size - i * u], [(i + 1) * u, size - i * u]]).flat().concat([[size, 0]]);
}

/** The same corner at all four, as one shape. */
function clip(s: Style): string {
  if (s.corner.size === 0 || s.corner.kind === "square" || s.corner.kind === "round") return "none";
  const c = corner(s), back = c.toReversed();
  return `polygon(${[
    ...c.map(([x, y]) => `${px(x)} ${px(y)}`),
    ...back.map(([x, y]) => `${far(x)} ${px(y)}`),
    ...c.map(([x, y]) => `${far(x)} ${far(y)}`),
    ...back.map(([x, y]) => `${px(x)} ${far(y)}`),
  ].join(", ")})`;
}

const GRID = {
  dots: "radial-gradient(var(--gme-faint) 1px, transparent 1px)",
  lines: "linear-gradient(var(--gme-faint) 1px, transparent 1px), linear-gradient(90deg, var(--gme-faint) 1px, transparent 1px)",
  none: "none",
};

/** A style as the values every component reads. The only way looks reach the page. */
export function styleToCss(s: Style): Vars {
  return {
    "--gme-ground": full(s.colour.ground),
    "--gme-sheet": full(s.colour.sheet),
    "--gme-ink": full(s.colour.ink),
    "--gme-soft": full(s.colour.soft),
    "--gme-line-colour": full(s.colour.line),
    "--gme-faint": full(s.colour.faint),
    "--gme-mark": full(s.colour.mark),
    "--gme-on-mark": full(s.colour.onMark),
    "--gme-secret": full(s.colour.secret),
    "--gme-font-text": `"${s.type.text}", system-ui, sans-serif`,
    "--gme-font-title": `"${s.type.title}", system-ui, sans-serif`,
    "--gme-size": `${s.type.size / 16}rem`,
    "--gme-line": px(s.line.width),
    "--gme-radius": px(s.corner.kind === "round" ? s.corner.size : 0),
    "--gme-clip": clip(s),
    "--gme-grid": GRID[s.grid],
    "--gme-ms": `${s.motion.ms}ms`,
    "--gme-ease": s.motion.steps ? `steps(${s.motion.steps}, end)` : "ease-out",
  };
}
