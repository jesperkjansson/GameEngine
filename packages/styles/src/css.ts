import { coloursOf, type Colours, type Style } from "./style";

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

/** A strip of line drawn by hand, whose end meets its beginning, lying down or standing up. */
function strip(width: number, wobble: number, standing: boolean): string {
  const length = 240, stray = wobble / 4, thick = width + stray * 2;
  const bend = (t: number) => (Math.sin(t) + 0.6 * Math.sin(3 * t + 1) + 0.4 * Math.sin(5 * t + 2)) / 1.6;
  const points = Array.from({ length: 31 }, (_, i) => {
    const along = i * 8, across = (thick / 2 + stray * bend((along / length) * 2 * Math.PI)).toFixed(2);
    return standing ? `${across} ${along}` : `${along} ${across}`;
  });
  const [w, h] = standing ? [thick, length] : [length, thick];
  return `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="M${points.join("L")}" fill="none" stroke="black" stroke-width="${width}"/></svg>`,
  )}")`;
}

/** Only straight corners are drawn by hand; the others have a shape of their own. */
function hand({ line: { width, wobble }, corner: { kind } }: Style): Vars {
  const on = wobble > 0 && kind === "square";
  const picture = (w: number, standing: boolean) => (on ? strip(w, wobble, standing) : "linear-gradient(black 0 0)");
  return {
    "--gme-hand-x": picture(width, false),
    "--gme-hand-y": picture(width, true),
    "--gme-hand-bold-x": picture(width * 2, false),
    "--gme-hand-bold-y": picture(width * 2, true),
    "--gme-hand-bold": px(width * 2 + wobble / 2),
    "--gme-fill-layer": on ? "-2" : "-1",
  };
}

const NAMES = { ground: "ground", sheet: "sheet", ink: "ink", soft: "soft", line: "line-colour", faint: "faint", mark: "mark", onMark: "on-mark", secret: "secret" } as const satisfies Record<keyof Colours, string>;
const named = (before: string, colours: Colours): Vars =>
  Object.fromEntries(Object.entries(NAMES).map(([key, name]) => [`--gme-${before}${name}`, full(colours[key as keyof Colours])]));

/** A style as the values every component reads. The only way looks reach the page. A surface puts its own set in the plain names. */
export function styleToCss(s: Style, night = false): Vars {
  const { paper, table } = coloursOf(s, night);
  return {
    ...named("", table),
    ...named("table-", table),
    ...named("paper-", paper),
    "--gme-font-text": `"${s.type.text}", system-ui, sans-serif`,
    "--gme-font-title": `"${s.type.title}", system-ui, sans-serif`,
    "--gme-size": `${s.type.size / 16}rem`,
    "--gme-line": px(s.line.width),
    "--gme-radius": px(s.corner.kind === "round" ? s.corner.size : 0),
    "--gme-clip": clip(s),
    ...hand(s),
    "--gme-ms": `${s.motion.ms}ms`,
    "--gme-ease": s.motion.steps ? `steps(${s.motion.steps}, end)` : "ease-out",
  };
}
