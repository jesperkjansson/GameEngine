import { describe, expect, it } from "vitest";
import { chooseRules, newCampaign } from "@gme/core";
import { loadSet, type Rules } from "@gme/rules";
import { LICENCES, canBeKept, fromRulesFile, isOurs, mine, ready, rulesFile } from "./rulesFile";

const file = (data: unknown) => new File([typeof data === "string" ? data : JSON.stringify(data)], "x.json");
const empty = newCampaign("x");

describe("opening", () => {
  it("takes what was saved, under an id of its own", async () => {
    const fate = await loadSet("fate"), read = await fromRulesFile(file(fate), empty);
    expect(read).toEqual({ ok: true, rules: { ...fate, id: "fate-condensed" }, faults: [] });
    const c = chooseRules(empty, (read as { rules: Rules }).rules);
    // The same again is the same rules; changed, they're others.
    expect(await fromRulesFile(file(fate), c)).toMatchObject({ rules: { id: "fate-condensed" } });
    expect(await fromRulesFile(file({ ...fate, about: "Mine" }), c)).toMatchObject({ rules: { id: "fate-condensed-2" } });
  });
  it("says what's wrong, in a word", async () => {
    const fate = await loadSet("fate");
    for (const [data, reason] of [["{", "broken"], ["[1]", "not-rules"], [{ format: "gme-campaign" }, "not-rules"], [{ ...fate, version: 9 }, "newer"], [{ ...fate, licence: "" }, "no-licence"], [{ ...fate, licence: undefined }, "no-licence"], [{ ...fate, credits: [] }, "no-licence"], [{ ...fate, sheets: [] }, "broken"], [`"${"x".repeat(2_000_000)}"`, "too-large"]] as const)
      expect(await fromRulesFile(file(data), empty), reason).toEqual({ ok: false, reason });
  });
  it("opens one where something doesn't add up, and says so", async () => {
    const set = await loadSet("empty");
    set.sheets[0]!.sections[0]!.parts.push({ id: "odd", name: "Odd", type: "worked", formula: "{gone} + 1" });
    expect(await fromRulesFile(file(set), empty)).toMatchObject({ ok: true, faults: ["Odd: gone isn't there."] });
  });
});

describe("saving", () => {
  it("knows ours from one that's changed", async () => {
    const fate = await loadSet("fate");
    expect(await isOurs(fate)).toBe(true);
    expect(await isOurs({ ...fate, name: "Mine" })).toBe(false);
    expect(await isOurs({ ...fate, id: "other" })).toBe(false);
  });
  it("says who made it, and keeps who made what it's from", async () => {
    const fate = ready(await loadSet("fate"), { name: "Dark Fate", author: "Ada", licence: "CC BY-SA 4.0", source: "" });
    expect(fate).toMatchObject({ name: "Dark Fate", licence: "CC BY 3.0, CC BY-SA 4.0" });
    expect(fate.credits.map((c) => c.author)).toEqual(["Evil Hat Productions, LLC", "Ada"]);
    expect(mine(fate)).toMatchObject({ author: "Ada", source: "", licence: "CC BY-SA 4.0" });
    const again = ready(fate, { name: "Dark Fate", author: "Ada and Bo", licence: "CC0 1.0", source: "https://example.com" });
    expect(again.credits.map((c) => [c.author, c.source])).toEqual([["Evil Hat Productions, LLC", fate.credits[0]!.source], ["Ada and Bo", "https://example.com"]]);
    const own = ready(await loadSet("empty"), { name: "Low Tide", author: "Ada", licence: "CC0 1.0", source: "" });
    expect(own.credits.map((c) => c.author)).toEqual(["Ada"]);
    expect(own.licence).toBe("CC0 1.0");
  });
  it("never puts one maker's name over another's", async () => {
    const sign = (author: string) => ({ name: "Low Tide", author, licence: "CC0 1.0", source: "" });
    let rules = ready(await loadSet("empty"), sign("Ada"));
    for (const author of ["Bo", "Cy"]) {
      const read = await fromRulesFile(file(rules), empty);
      if (!read.ok) throw new Error(read.reason);
      expect(mine(read.rules)).toBeUndefined();
      rules = ready({ ...read.rules, about: `By ${author}` }, sign(author));
    }
    expect(rules.credits.map((c) => c.author)).toEqual(["Ada", "Bo", "Cy"]);
  });
  it("passed on and on, it can still be opened, until it says it can't", async () => {
    let rules = await loadSet("fate");
    for (let i = 0; i < 90; i++) {
      const signed = ready(rules, { name: "Passed on", author: `Maker ${i}`, licence: LICENCES[i % 3]!, source: "" });
      const read = await fromRulesFile(file(signed), empty);
      if (!read.ok) throw new Error(`${i}: ${read.reason}`);
      rules = read.rules;
    }
    for (let i = 0; i < 30; i++) {
      const signed = ready(rules, { name: "Passed on", author: `More ${i}`, licence: "CC0 1.0", source: "" });
      if (!canBeKept(signed)) return;
      rules = ((await fromRulesFile(file(signed), empty)) as { rules: Rules }).rules;
    }
    throw new Error("Never said");
  });
  it("names someone who changes it again and again once", async () => {
    let rules = await loadSet("fate");
    for (let i = 0; i < 5; i++) rules = ((await fromRulesFile(file(ready(rules, { name: "Dark Fate", author: "Ada", licence: "CC0 1.0", source: "" })), empty)) as { rules: Rules }).rules;
    expect(rules.credits.map((c) => c.author)).toEqual(["Evil Hat Productions, LLC", "Ada"]);
  });
  it("gives a file that can be opened", async () => {
    const own = ready(await loadSet("empty"), { name: "Low Tide", author: "Ada", licence: "CC0 1.0", source: "" }), { name, blob } = rulesFile(own);
    expect(name).toBe("low-tide.rules.json");
    expect(await fromRulesFile(new File([blob], name), empty)).toMatchObject({ ok: true, rules: { id: "low-tide", name: "Low Tide" } });
  });
});
