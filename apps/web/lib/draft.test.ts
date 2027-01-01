import { beforeEach, describe, expect, it, vi } from "vitest";
import { dropDraft, keepDraft, readDraft, type Draft } from "./draft";

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
});
const draft: Draft = { method: "mystery", kind: "space", styleId: "star", answers: { place: ["Saltholm"], clues: ["a", "", "c"] }, rolled: ["a"], mine: { "place.0": ["Home"] }, name: "" };

describe("a story under way", () => {
  it("comes back as it was kept", () => {
    keepDraft(draft);
    expect(readDraft()).toEqual(draft);
    dropDraft();
    expect(readDraft()).toBeNull();
  });
  it.each([
    ["nothing", ""], ["not JSON", "{"], ["null", "null"], ["a list", "[]"],
    ["a method that isn't there", JSON.stringify({ ...draft, method: "opera" })],
    ["answers that aren't words", JSON.stringify({ ...draft, answers: { place: [4] } })],
    ["an answer that isn't a list", JSON.stringify({ ...draft, answers: { place: "x" } })],
    ["own words that aren't words", JSON.stringify({ ...draft, mine: { a: "x" } })],
    ["no answers", JSON.stringify({ ...draft, answers: undefined })],
  ])("is nothing when it's %s", (_, text) => {
    kept.set("gme-start", text);
    expect(readDraft()).toBeNull();
  });
  it("does without a browser that won't store", () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); }, removeItem: () => { throw new Error(); } });
    keepDraft(draft);
    dropDraft();
    expect(readDraft()).toBeNull();
  });
});
