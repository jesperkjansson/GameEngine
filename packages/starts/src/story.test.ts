import { describe, expect, it } from "vitest";
import { mentionsIn, parseCampaign, plain, playerView, secretsIn, type Campaign } from "@gme/core";
import { build, lead, parseMethod, sketch, split, type Answers, type Method } from "./index";
import data from "./methods/mystery.json";

const read = (d: unknown): Method => {
  const r = parseMethod(d);
  if (!r.ok) throw new Error(r.reason);
  return r.method;
};
const mystery = read(data);
const full: Answers = {
  place: ["Saltholm, a harbour that freezes in winter"],
  what: ["The light goes out"],
  who: ["Ingrid, who keeps the lighthouse"],
  truth: ["She put it out herself, to hide a boat."],
  clues: ["A burnt letter", "Lamp oil on her sleeve", "Wet shoes"],
  where: ["The boathouse", "The lamp room", "The inn"],
  suspect: ["Nils, who came last week"],
};
const scenes = (c: Campaign) => c.chapters.flatMap((ch) => ch.sceneIds).map((id) => c.scenes[id]!);
const titles = (c: Campaign) => scenes(c).map((s) => s.title);
const text = (c: Campaign, i: number) => plain(scenes(c)[i]!.body, c.entities);
const reachable = (c: Campaign) => {
  const seen = new Set([scenes(c)[0]!.id]);
  for (const id of seen) for (const l of c.links) if (l.from === id) seen.add(l.to);
  return seen.size === scenes(c).length;
};

describe("a name in an answer", () => {
  it("is what stands before the first comma", () => expect(split("Ingrid, who keeps the light, alone")).toEqual({ name: "Ingrid", rest: "who keeps the light, alone" }));
  it("is all of it without one", () => expect(split(" Saltholm ")).toEqual({ name: "Saltholm", rest: "" }));
});

describe("the line above a question", () => {
  const at = (id: string) => mystery.questions.findIndex((q) => q.id === id);
  it("uses a name from before", () => expect(lead(mystery, at("who"), full)).toBe("Someone in Saltholm knows why."));
  it("does without when there is none, or none that fits in a sentence", () => {
    expect(lead(mystery, at("who"), {})).toBe("Someone knows why.");
    expect(lead(mystery, at("who"), { place: ["A town so far away that nobody has ever come back to tell about it"] })).toBe("Someone knows why.");
    expect(lead(mystery, at("who"), { place: ["one\ntwo"] })).toBe("Someone knows why.");
  });
  it("writes the in the middle of a sentence", () => expect(lead(mystery, at("who"), { place: ["The Hotel Astoria, closed"] })).toBe("Someone in the Hotel Astoria knows why."));
  it("knows a library once it has been named", () => expect(lead(mystery, at("who"), { place: ["A great library, half empty"] })).toBe("Someone in the great library knows why."));
  it("never reads a name as one of its own marks", () => expect(lead(mystery, at("who"), { place: ["{who} $&"] })).toBe("Someone in {who} $& knows why."));
  it("isn't there for the first question", () => expect(lead(mystery, 0, full)).toBe(""));
});

describe("a story from answers", () => {
  const c = build(mystery, full, "The Skarv light", "case");

  it("is a campaign with the name and look that were chosen", () => {
    expect(c).toMatchObject({ name: "The Skarv light", styleId: "case", rulesId: null });
    expect(parseCampaign(JSON.parse(JSON.stringify(c)))).toEqual({ ok: true, campaign: c });
  });
  it("has the scenes in order, all reached from the first", () => {
    expect(titles(c)).toEqual(["The light goes out", "The boathouse", "The lamp room", "The inn", "The truth comes out"]);
    expect(reachable(c)).toBe(true);
    expect(new Set(scenes(c).map((s) => `${s.at.x} ${s.at.y}`)).size).toBe(5);
  });
  it("has everyone who was named, with the rest as a note", () => {
    expect(Object.values(c.entities).map((e) => [e.kind, e.name, e.note])).toEqual([
      ["place", "Saltholm", "a harbour that freezes in winter"],
      ["person", "Ingrid", "who keeps the lighthouse"],
      ["clue", "A burnt letter", ""],
      ["clue", "Lamp oil on her sleeve", ""],
      ["clue", "Wet shoes", ""],
      ["person", "Nils", "who came last week"],
    ]);
  });
  it("lets each clue be found in two scenes", () => {
    for (const clue of Object.values(c.entities).filter((e) => e.kind === "clue")) expect(scenes(c).filter((s) => mentionsIn(s.body).includes(clue.id))).toHaveLength(2);
  });
  it("keeps what really happened from the players", () => {
    expect(secretsIn(scenes(c)[4]!.body)).toBe(1);
    expect(text(c, 4)).toContain("She put it out herself, to hide a boat.");
    expect(JSON.stringify(playerView(c))).not.toContain("She put it out");
  });
  it("makes titles of short answers and text of long ones, word for word", () => {
    const long = "The light goes out, and the boats that were on their way home never come in to the harbour.";
    const d = build(mystery, { ...full, what: [long] }, "", "case");
    expect(titles(d)[0]).toBe("What people notice");
    expect(text(d, 0).split("\n")[0]).toBe(long);
    expect(text(c, 0)).not.toContain("The light goes out");
  });
  it("keeps someone whose name is a whole story", () => {
    const long = "someone who has lived on the island for so long that no one remembers their name any more";
    const made = Object.values(build(mystery, { who: [long] }, "", "paper").entities)[0]!;
    expect(made.name).toBe("Someone who lives here");
    expect(plain(made.body)).toBe(long);
  });
  it("holds together when everything is skipped, and asks instead", () => {
    const d = build(mystery, {}, "", "paper");
    expect(titles(d)).toEqual(["What people notice", "The first place to look", "The second place to look", "The third place to look", "The truth comes out"]);
    expect(d.entities).toEqual({});
    expect(reachable(d)).toBe(true);
    expect(scenes(d)[0]!.asks).toEqual(["What do people notice first?", "Where does it happen?", "Who wants it kept hidden?", "How do the heroes hear about it, and why does it matter to them?"]);
    expect(scenes(d)[4]!.asks).toContain("What really happened?");
    for (const s of scenes(d)) expect(new Set(s.asks).size).toBe(s.asks!.length);
    expect(parseCampaign(JSON.parse(JSON.stringify(d)))).toEqual({ ok: true, campaign: d });
  });
  it.each(["   ", ",", ", who", "a,", "{place}", "<b>x</b>", "🦀", "a".repeat(20_000), "one\ntwo", "\n\n", "constructor", "__proto__"])("takes %j as it is", (odd) => {
    const d = build(mystery, Object.fromEntries(mystery.questions.map((q) => [q.id, [odd, odd, odd]])), odd, "paper");
    expect(parseCampaign(JSON.parse(JSON.stringify(d)))).toEqual({ ok: true, campaign: d });
    const all = [...scenes(d).flatMap((s) => [s.title, plain(s.body, d.entities)]), ...Object.values(d.entities).flatMap((e) => [e.name, e.note, plain(e.body)])].join("\n");
    for (const line of odd.split(/[\n,]/).map((l) => l.trim()).filter(Boolean)) expect(all).toContain(line);
    for (const s of scenes(d)) expect(s.title).not.toBe("");
    for (const e of Object.values(d.entities)) expect(e.name.length).toBeGreaterThan(0);
    sketch(mystery, Object.fromEntries(mystery.questions.map((q) => [q.id, [odd]])));
  });
});

describe("the map", () => {
  const see = (a: Answers, now?: number) => Object.fromEntries(sketch(mystery, a, now).things.map((t) => [t.key, [t.state, t.label]]));
  it("starts with one open spot", () => {
    const { things, paths } = sketch(mystery, {}, 0);
    expect(things.filter((t) => t.state !== "waiting").map((t) => t.key)).toEqual(["place"]);
    expect(paths.some((p) => p.drawn)).toBe(false);
  });
  it("draws what is answered and opens what is asked", () => {
    const now = see({ place: full["place"]!, what: full["what"]! }, 2);
    expect(now).toMatchObject({ place: ["drawn", "Saltholm"], first: ["drawn", "The light goes out"], who: ["open", "Someone who lives here"], one: ["waiting", "The first place to look"] });
    expect(sketch(mystery, full, 2).paths.find((p) => p.from === "first" && p.to === "place")).toMatchObject({ drawn: true, type: "with" });
  });
  it("leaves a skipped scene open, as the way goes through it, and a skipped person out", () => {
    expect(see({ place: full["place"]! }, 3)).toMatchObject({ first: ["open", "What people notice"], who: ["waiting", "Someone who lives here"] });
  });
  it("is whole at the end, and knows which question each thing came from", () => {
    const { things, paths } = sketch(mystery, { ...full, suspect: [] });
    expect(things.filter((t) => t.state === "drawn").map((t) => t.key)).toEqual(mystery.things.map((t) => t.key).filter((k) => k !== "suspect"));
    expect(paths.filter((p) => p.type === "way").every((p) => p.drawn)).toBe(true);
    expect(things.find((t) => t.key === "clueB")).toMatchObject({ sources: [{ question: 4, field: 1 }] });
  });
  it("never says the secret", () => expect(JSON.stringify(sketch(mystery, full))).not.toContain("She put it out"));
});

describe("a method from a stranger", () => {
  const change = (edit: (d: typeof data) => void) => {
    const d = structuredClone(data);
    edit(d);
    return parseMethod(d);
  };
  it("is read when it holds together", () => expect(change(() => {}).ok).toBe(true));
  it.each<[string, (d: typeof data) => void]>([
    ["a way to somewhere that isn't there", (d) => { d.things[1]!.leads = ["nowhere"]; }],
    ["a way to a person", (d) => { d.things[1]!.leads = ["who"]; }],
    ["an answer to a question that isn't asked", (d) => { d.things[0]!.from = "weather"; }],
    ["a field that isn't there", (d) => { d.things[3]!.from = "where.3"; }],
    ["a scene nothing leads to", (d) => { d.things.find((t) => t.key === "two")!.leads = []; d.things[1]!.leads = ["one", "three"]; }],
    ["a name from a later question", (d) => { d.questions[1]!.lead!.text = "{suspect} is here."; }],
    ["two things with one key", (d) => { d.things[2]!.key = "place"; }],
    ["a question no one hears the answer to", (d) => { d.things.pop(); d.things.forEach((t) => { if (t.leads) t.leads = t.leads.filter((l) => l !== "end"); }); }],
    ["a chapter that isn't there", (d) => { Object.assign(d.things[1]!, { chapter: 4 }); }],
    ["no questions", (d) => { d.questions = []; }],
  ])("is refused with %s", (_, edit) => {
    const r = change(edit);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason.length).toBeGreaterThan(10);
  });
});
