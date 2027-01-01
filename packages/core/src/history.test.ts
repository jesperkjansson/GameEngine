import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { newCampaign, type Campaign } from "./campaign";
import { record, redo, startHistory, undo } from "./history";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());
const named = (c: Campaign, name: string): Campaign => ({ ...c, name });
const start = () => startHistory(newCampaign("0"));

it("goes back and forward to the same campaign", () => {
  const a = start(), b = record(a, named(a.now, "1"));
  expect(undo(b).now).toBe(a.now);
  expect(redo(undo(b)).now).toBe(b.now);
  expect(undo(a)).toBe(a);
  expect(redo(a)).toBe(a);
});
it("forgets what was undone once something new is done", () => {
  let h = start();
  h = record(h, named(h.now, "1"));
  h = undo(h);
  h = record(h, named(h.now, "2"));
  expect(redo(h)).toBe(h);
});
it("keeps a hundred steps", () => {
  let h = start();
  for (let i = 1; i <= 200; i++) h = record(h, named(h.now, String(i)));
  expect(h.past).toHaveLength(100);
});
it("makes one step of writing in the same place", () => {
  let h = start();
  h = record(h, named(h.now, "S"), "title");
  vi.advanceTimersByTime(400);
  h = record(h, named(h.now, "Sk"), "title");
  expect(undo(h).now.name).toBe("0");
  vi.advanceTimersByTime(1100);
  h = record(h, named(h.now, "Ska"), "title");
  expect(undo(h).now.name).toBe("Sk");
  h = record(h, named(h.now, "other"), "summary");
  expect(undo(h).now.name).toBe("Ska");
});
it("starts a new step after going back", () => {
  let h = start();
  h = record(h, named(h.now, "1"), "title");
  h = undo(h);
  h = record(h, named(h.now, "2"), "title");
  expect(undo(h).now.name).toBe("0");
});
it("ignores a change that changes nothing", () => {
  const h = start();
  expect(record(h, h.now)).toBe(h);
});
