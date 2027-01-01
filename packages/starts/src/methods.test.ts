import { describe, expect, it } from "vitest";
import { parseCampaign, plain, playerView, type Campaign } from "@gme/core";
import { KINDS_OF_STORY, METHODS, build, lead, loadTable, parseMethod, rollAll, sketch, type Answers, type Method } from "./index";

const scenes = (c: Campaign) => c.chapters.flatMap((ch) => ch.sceneIds).map((id) => c.scenes[id]!);
const fields = (m: Method) => m.questions.flatMap((q) => (q.fields ?? [""]).map((_, i) => [q.id, i] as const));
/** An answer of its own for every field, such as "where 1". */
const all = (m: Method): Answers => Object.fromEntries(m.questions.map((q) => [q.id, (q.fields ?? [""]).map((_, i) => `${q.id} ${i}`)]));

function holdsTogether(c: Campaign) {
  expect(parseCampaign(JSON.parse(JSON.stringify(c)))).toEqual({ ok: true, campaign: c });
  const seen = new Set([scenes(c)[0]!.id]);
  for (const id of seen) for (const l of c.links) if (l.from === id) seen.add(l.to);
  expect(seen.size).toBe(Object.keys(c.scenes).length);
  for (const s of scenes(c)) {
    expect(s.title).not.toBe("");
    expect(s.asks!.length).toBeGreaterThan(0);
  }
  const places = scenes(c).map((s) => s.at);
  for (const a of places) for (const b of places) if (a !== b) expect(Math.abs(a.x - b.x) >= 400 || Math.abs(a.y - b.y) >= 200).toBe(true);
}

it.each([["evening", 0], ["villain", 1], ["mystery", 2], ["acts", 3]] as const)("%s can be read", (_, i) => expect(parseMethod(METHODS[i])).toEqual({ ok: true, method: METHODS[i] }));
it("has the four methods, with as many questions as were promised", () =>
  expect(METHODS.map((m) => [m.id, m.questions.length])).toEqual([["evening", 6], ["villain", 7], ["mystery", 7], ["acts", 8]]));

describe.each(METHODS.map((m) => [m.name, m] as const))("%s", (_, m) => {
  it("holds together when everything is answered, and uses every answer", () => {
    const c = build(m, all(m), "x", "paper");
    holdsTogether(c);
    const said = [...scenes(c).flatMap((s) => [s.title, plain(s.body)]), ...Object.values(c.entities).flatMap((e) => [e.name, plain(e.body)])].join("\n");
    for (const [id, i] of fields(m)) expect(said).toContain(`${id} ${i}`);
  });
  it("holds together when everything is skipped, and then asks every question", () => {
    const c = build(m, {}, "", "paper");
    holdsTogether(c);
    expect(c.entities).toEqual({});
    const asks = scenes(c).flatMap((s) => s.asks!);
    for (const q of m.questions) if (!(m.id === "villain" && q.id === "want")) expect(asks).toContain(q.ask);
  });
  it.each(KINDS_OF_STORY.map((k) => k.id))("holds together by dice alone: %s", async (kind) => {
    const table = await loadTable(kind);
    for (let i = 0; i < 20; i++) {
      const a = rollAll(m, table).answers;
      for (const [id, n] of fields(m)) expect(a[id]![n]!.trim()).not.toBe("");
      holdsTogether(build(m, a, "", "paper"));
      for (let q = 0; q < m.questions.length; q++) expect(lead(m, q, a)).not.toMatch(/[{}]/);
    }
  });
  it("has room on the map for everything", () => {
    const { things } = sketch(m, all(m));
    for (const a of things) for (const b of things) if (a !== b) expect(Math.abs(a.col - b.col) >= 1 || Math.abs(a.row - b.row) >= 1.2, `${a.key} and ${b.key}`).toBe(true);
  });
  it("carries the story on above every question but the first", () => {
    expect(m.questions[0]!.lead).toBeUndefined();
    for (const q of m.questions.slice(1)) expect(q.lead?.text).toBeTruthy();
  });
});

it("keeps the villain's plan and its end from the players", () => {
  const m = METHODS.find((x) => x.id === "villain")!;
  const seen = JSON.stringify(playerView(build(m, { ...all(m), want: ["To drown the town"], win: ["Nobody is left"] }, "x", "paper")));
  expect(seen).not.toContain("To drown the town");
  expect(seen).not.toContain("Nobody is left");
  expect(seen).toContain("who 0");
});
it("names the chapters of the three acts", () => expect(build(METHODS[3]!, {}, "", "paper").chapters.map((ch) => [ch.title, ch.sceneIds.length])).toEqual([["Beginning", 2], ["Trouble", 3], ["Resolution", 2]]));
