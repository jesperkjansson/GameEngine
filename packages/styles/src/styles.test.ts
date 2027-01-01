import { describe, expect, it } from "vitest";
import { STYLES, contrast, paper, parseStyle, problems, styleToCss } from "./index";

const change = (edit: (s: ReturnType<typeof structuredClone<typeof paper>>) => void) => {
  const s = structuredClone(paper);
  edit(s);
  return parseStyle(s);
};

describe.each(STYLES.map((s) => [s.id, s] as const))("%s", (_, style) => {
  it("is a whole style", () => expect(parseStyle(JSON.parse(JSON.stringify(style)))).toEqual({ ok: true, style }));
  it("can be read", () => expect(problems(style)).toEqual([]));
});

it("has blank paper first, and pixel", () => expect(STYLES.map((s) => s.id)).toEqual(["paper", "pixel"]));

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
