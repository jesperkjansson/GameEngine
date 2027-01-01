import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { PNG } from "pngjs";
import { STYLES, coloursOf, contrast, paper, parseStyle, pixel, problems, styleToCss } from "./index";
import { CUTS } from "./testing";

const change = (edit: (s: ReturnType<typeof structuredClone<typeof paper>>) => void) => {
  const s = structuredClone(paper);
  edit(s);
  return parseStyle(s);
};

describe.each(STYLES.map((s) => [s.id, s] as const))("%s", (_, style) => {
  it("is a whole style", () => expect(parseStyle(JSON.parse(JSON.stringify(style)))).toEqual({ ok: true, style }));
  it("can be read", () => expect(problems(style)).toEqual([]));
});

it("has blank paper first, and eight more", () =>
  expect(STYLES.map((s) => s.id)).toEqual(["paper", "pixel", "map", "star", "case", "vigil", "plan", "terminal", "picture"]));

describe("every font a style names", () => {
  const find = createRequire(import.meta.url), fonts = readFileSync(join(import.meta.dirname, "../fonts.css"), "utf8");
  it("has Pixelbasel, its licence, and its letters", () => {
    const folder = join(import.meta.dirname, "../fonts");
    expect(fonts).toContain('url("./fonts/Pixelbasel.woff2")');
    expect(readFileSync(join(folder, "Pixelbasel-OFL.txt"), "utf8")).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(pixel.credits.find((c) => c.what === "The font Pixelbasel")?.licence).toBe("OFL-1.1");
  });
  const named = STYLES.flatMap((s) => [...new Set([s.type.text, s.type.title])].filter((font) => font !== "Pixelbasel").map((font) => [font, s] as const));
  it.each(named)("%s comes with the engine, is free to pass on, and can write in many languages", (font, style) => {
    const folder = dirname(find.resolve(`@fontsource/${font.toLowerCase().replaceAll(" ", "-")}/package.json`));
    const name = `@fontsource/${font.toLowerCase().replaceAll(" ", "-")}`;
    for (const weight of ["400", "700"]) {
      if (existsSync(join(folder, `${weight}.css`))) expect(fonts).toContain(`"${name}/${weight}.css"`);
    }
    const { license } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
    expect(style.credits.find((c) => c.what === `The font ${font}`)?.licence).toBe(license);
const ranges = [...readFileSync(join(folder, "400.css"), "utf8").matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)].map(([, from, to]) => [parseInt(from!, 16), parseInt(to ?? from!, 16)] as const);
    const missing = [..."abcXYZ0189?!åäöÅÄÖéñüçßøæ“”’–…"].filter((ch) => !ranges.some(([from, to]) => ch.codePointAt(0)! >= from && ch.codePointAt(0)! <= to));
    expect(missing).toEqual([]);
  });
});

it("knows how well two colours can be told apart", () => {
  expect(contrast("#000", "#fff")).toBeCloseTo(21);
  expect(contrast("#ffffff", "#FFF")).toBe(1);
  expect(contrast("#777", "#fff")).toBeCloseTo(4.48, 2);
});

it("says which words are hard to read", () => {
  const r = change((s) => { s.colour.soft = "#cccccc"; });
  if (!r.ok) throw new Error(r.reason);
  expect(problems(r.style).map((p) => p.pair)).toEqual(["soft on ground", "soft on sheet"]);
});

describe("a style from a stranger", () => {
  it("must say who made what is in it, and under which licence", () => {
    expect(change((s) => { s.credits = []; }).ok).toBe(false);
    expect(change((s) => { s.credits[0]!.licence = ""; }).ok).toBe(false);
    expect(change((s) => { s.credits[0]!.source = "javascript:alert(1)"; }).ok).toBe(false);
  });
  it.each(["url(https://x.example/a)", "#fff; background: red", "red", "var(--x)", "#12345"])("can't put %s where a colour goes", (value) => {
    expect(change((s) => { s.colour.ink = value; }).ok).toBe(false);
  });
  it("can't put anything but a name where a font goes", () => {
    expect(change((s) => { s.type.text = 'x"; } body { display: none'; }).ok).toBe(false);
    expect(change((s) => { s.type.text = "Atkinson Hyperlegible"; }).ok).toBe(true);
  });
  it("can't make text too small or lines absurd", () => {
    expect(change((s) => { s.type.size = 4; }).ok).toBe(false);
    expect(change((s) => { s.line.width = 400; }).ok).toBe(false);
  });
  it("says where it is wrong", () => expect(change((s) => { s.colour.ink = "red"; })).toMatchObject({ ok: false, reason: expect.stringContaining("colour.ink") }));
});

it("becomes values for the page", () => {
  const css = styleToCss(paper);
  expect(css["--gme-ink"]).toBe("#1d1d1b");
  expect(css["--gme-on-mark"]).toBe("#ffffff");
  expect(css["--gme-font-text"]).toBe('"Atkinson Hyperlegible", system-ui, sans-serif');
  expect(css["--gme-size"]).toBe("0.9375rem");
  expect(css["--gme-line"]).toBe("1.5px");
  expect(css["--gme-clip"]).toBe("none");
  expect(css["--gme-radius"]).toBe("0px");
});

it("cuts corners in the shape the style asks for", () => {
  const pixel = STYLES[1]!;
  expect(styleToCss(pixel)["--gme-clip"]).toMatch(/^polygon\(/);
  expect(styleToCss(pixel)["--gme-ease"]).toBe("steps(4, end)");
  expect(styleToCss({ ...paper, corner: { kind: "round", size: 8 } })["--gme-radius"]).toBe("8px");
  expect(styleToCss({ ...paper, corner: { kind: "cut", size: 14 } })["--gme-clip"]).toContain("14px");
});

it("draws by hand only where the style asks for it", () => {
  expect(styleToCss(paper)["--gme-hand-x"]).toMatch(/^url\("data:image\/svg\+xml,/);
  expect(styleToCss({ ...paper, line: { width: 1.5, wobble: 0 } })["--gme-hand-x"]).not.toContain("url");
  expect(styleToCss(STYLES[1]!)["--gme-hand-x"]).not.toContain("url");
});

describe("a style with a material", () => {
  const made = (edit: (s: Record<string, unknown>) => void) => { const s = structuredClone(pixel) as unknown as Record<string, unknown>; edit(s); return parseStyle(s); };
  it("can only name one that comes with the engine", () => {
    expect(made(() => {}).ok).toBe(true);
    expect(made((s) => { s["material"] = "https://x.example/wood.png"; })).toMatchObject({ ok: false, reason: expect.stringContaining("material") });
  });
  it("is held to the same in every set of colours", () => {
    const bad = { ...pixel.colour, ink: "url(https://x.example/a)" };
    expect(made((s) => { s["table"] = bad; }).ok).toBe(false);
    expect(made((s) => { s["night"] = { colour: bad, table: pixel.colour }; }).ok).toBe(false);
  });
  it("has one set of colours for the table and one for paper", () => {
    const css = styleToCss(pixel);
    expect(css["--gme-ink"]).toBe(pixel.table!.ink);
    expect(css["--gme-table-ink"]).toBe(pixel.table!.ink);
    expect(css["--gme-paper-ink"]).toBe(pixel.colour.ink);
    expect(styleToCss(pixel, true)["--gme-paper-ink"]).toBe(pixel.night!.colour.ink);
  });
  it("is the same on both, and by night, when it says no more", () => {
    expect(coloursOf(paper)).toEqual({ paper: paper.colour, table: paper.colour });
    expect(styleToCss(paper, true)).toEqual(styleToCss(paper));
  });
  it("says what is hard to read in each set", () => {
    const pale = { ...pixel, night: { ...pixel.night!, table: { ...pixel.night!.table, soft: pixel.night!.table.ground } } };
    expect(problems(pale).map((p) => p.pair)).toContain("soft on ground, on the table by night");
  });

  /** Colours that cover more than 2% of a piece, inside its cut. */
  function seen(piece: keyof typeof CUTS, when: string) {
    const png = PNG.sync.read(readFileSync(join(import.meta.dirname, `../materials/table/${when}/${piece}.png`))), cut = CUTS[piece], count = new Map<string, number>();
    for (let y = cut; y < png.height - cut; y++) for (let x = cut; x < png.width - cut; x++) {
      const i = (y * png.width + x) * 4, hex = `#${png.data.subarray(i, i + 3).toString("hex")}`;
      count.set(hex, (count.get(hex) ?? 0) + 1);
    }
    const all = (png.width - cut * 2) * (png.height - cut * 2);
    return [...count].filter(([, n]) => n > all * 0.02).map(([hex]) => hex);
  }
  it.each(["day", "night"])("can be read on the finished pictures by %s", (when) => {
    const { paper: onPaper, table } = coloursOf(pixel, when === "night");
    const hard = ([["wood", table, ["ink", "soft", "secret"]], ["paper", onPaper, ["ink", "soft", "secret"]], ["card", onPaper, ["ink", "soft", "secret"]], ["card-on", onPaper, ["ink", "soft", "secret"]], ["tile", table, ["ink", "soft"]], ["tile-on", table, ["ink"]], ["button", table, ["ink"]], ["button-main", table, ["ink"]]] as const)
      .flatMap(([piece, colours, words]) => seen(piece, when).flatMap((on) => words.map((word) => ({ word, piece, on, ratio: contrast(colours[word], on) }))))
      .filter((x) => x.ratio < 4.5);
    expect(hard).toEqual([]);
  });
});
