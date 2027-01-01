import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { addScene, newCampaign, type Campaign } from "@gme/core";
import { addFromFile, fromFile, toFile } from "./files";
import { closeStorage, listCampaigns, load, remove, save } from "./storage";
import { createCampaignStore } from "./store";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = (what: () => unknown) => vi.waitFor(async () => { if (!(await what())) throw new Error("not yet"); }, { timeout: 1000, interval: 10 });
const named = (name: string) => (c: Campaign) => ({ ...c, name });
const file = (text: string) => new File([text], "x.campaign.json");

const kept = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
beforeEach(() => { closeStorage(); globalThis.indexedDB = new IDBFactory(); kept.clear(); });
const full = () => vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
afterEach(() => void vi.restoreAllMocks());

async function stored(name = "Skarv") {
  const c = newCampaign(name);
  expect(await save(c, null)).toBe("saved");
  return c;
}
async function opened(c: Campaign) {
  const store = createCampaignStore();
  await store.getState().open(c.id);
  return store;
}

it("keeps campaigns, last changed first", async () => {
  const a = { ...newCampaign("A"), updatedAt: 1 }, b = { ...newCampaign("B"), updatedAt: 2 };
  await save(a, null); await save(b, null);
  expect((await listCampaigns()).map((x) => x.name)).toEqual(["B", "A"]);
  expect(await load(a.id)).toEqual(a);
  await remove(a.id);
  expect(await load(a.id)).toBeNull();
});

it("stores a change within half a second, also while more is being written", async () => {
  const c = await stored(), store = await opened(c);
  const t = Date.now();
  while (Date.now() - t < 480) { store.getState().change(named(`n${Date.now()}`), "name"); await wait(20); }
  expect((await load(c.id))!.name).toMatch(/^n/);
  await until(async () => store.getState().status === "saved");
  expect((await load(c.id))!.name).toBe(store.getState().campaign!.name);
});

it("stores at once when the page is put away", async () => {
  const c = await stored(), store = await opened(c);
  store.getState().change(named("away"));
  expect(store.getState().status).toBe("saving");
  await store.getState().flush();
  expect((await load(c.id))!.name).toBe("away");
});

it("never writes over what another tab has saved since", async () => {
  const c = await stored(), a = await opened(c), b = await opened(c);
  a.getState().change(named("A's")); await a.getState().flush();
  b.getState().change(named("B's")); await b.getState().flush();
  expect(b.getState().status).toBe("newer-elsewhere");
  expect(b.getState().campaign!.name).toBe("B's");
  expect((await load(c.id))!.name).toBe("A's");
  b.getState().change(named("B's again")); await b.getState().flush();
  expect((await load(c.id))!.name).toBe("A's");
  const copy = await b.getState().keepAsCopy();
  expect((await load(copy!))!.name).toBe("B's again (copy)");
  expect((await load(c.id))!.name).toBe("A's");
});

it("follows another tab when there is nothing of its own to lose", async () => {
  const c = await stored(), a = await opened(c), b = await opened(c);
  a.getState().change(named("A's")); await a.getState().flush();
  await b.getState().refresh();
  expect(b.getState().campaign!.name).toBe("A's");
  expect(b.getState().status).toBe("saved");
});

it("says so when the browser can't store, and keeps what was written", async () => {
  const c = await stored(), store = await opened(c);
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
  store.getState().change(named("precious")); await store.getState().flush();
  expect(store.getState().status).toBe("cannot-store");
  expect(store.getState().campaign!.name).toBe("precious");
  vi.restoreAllMocks();
  store.getState().change(named("precious!")); await store.getState().flush();
  expect(store.getState().status).toBe("saved");
});

it("undoes, and stores that too", async () => {
  const c = await stored(), store = await opened(c);
  store.getState().change((x) => addScene(x, x.chapters[0]!.id).campaign);
  store.getState().undo(); await store.getState().flush();
  expect(Object.keys((await load(c.id))!.scenes)).toHaveLength(1);
  store.getState().redo(); await store.getState().flush();
  expect(Object.keys((await load(c.id))!.scenes)).toHaveLength(2);
});

it("says when a campaign isn't there", async () => {
  const store = createCampaignStore();
  await store.getState().open("gone");
  expect(store.getState().status).toBe("not-found");
});

it("travels as a file and comes back the same", async () => {
  const c = await stored("The Skarv light: Åse's tale"), { name, blob } = toFile(c);
  expect(name).toBe("the-skarv-light-ases-tale.campaign.json");
  expect(toFile({ ...c, name: "???" }).name).toBe("campaign.campaign.json");
  expect(await fromFile(new File([blob], name))).toEqual({ ok: true, campaign: c });
  const twice = await addFromFile(new File([blob], name));
  if (!twice.ok) throw new Error(twice.reason);
  expect(twice.campaign.id).not.toBe(c.id);
  expect(twice.campaign.name).toBe("The Skarv light: Åse's tale (copy)");
  await remove(c.id);
  expect(await addFromFile(new File([blob], name))).toEqual({ ok: true, campaign: c });
});

it("refuses files it can't read and leaves the rest alone", async () => {
  await stored();
  const before = await listCampaigns();
  for (const [text, reason] of [["a shopping list", "broken"], ["", "broken"], ["[1]", "not-a-campaign"], [JSON.stringify({ format: "gme-campaign", version: 3 }), "newer"]] as const) {
    expect(await addFromFile(file(text))).toEqual({ ok: false, reason });
  }
  expect(await listCampaigns()).toEqual(before);
});

it("finds what was written in the last moment before the page was gone", async () => {
  const c = await stored(), gone = await opened(c);
  gone.getState().change(named("last words"));
  full(); // the database didn't make it in time
  gone.getState().leave(); await gone.getState().flush();
  vi.restoreAllMocks();
  const store = await opened(c);
  expect(store.getState().campaign!.name).toBe("last words");
  await store.getState().flush();
  expect((await load(c.id))!.name).toBe("last words");
  expect(kept.size).toBe(0);
});

it("leaves nothing behind when it could store after all", async () => {
  const c = await stored(), store = await opened(c);
  store.getState().change(named("in time"));
  store.getState().leave(); await store.getState().flush();
  expect(kept.size).toBe(0);
  store.getState().leave();
  expect(kept.size).toBe(0);
});

it("doesn't put last words over what another tab has saved since", async () => {
  const c = await stored(), gone = await opened(c), other = await opened(c);
  other.getState().change(named("newer")); await other.getState().flush();
  await wait(5);
  gone.getState().change(named("last words")); gone.getState().leave(); await gone.getState().flush();
  const store = await opened(c);
  expect(store.getState().status).toBe("newer-elsewhere");
  expect(store.getState().campaign!.name).toBe("last words");
  await store.getState().loadNewer();
  expect(store.getState()).toMatchObject({ status: "saved", campaign: { name: "newer" } });
  expect(kept.size).toBe(0);
});

it("keeps what couldn't be stored when you leave and come back", async () => {
  const c = await stored(), other = await stored("Other"), store = await opened(c);
  full();
  store.getState().change(named("precious"));
  await store.getState().open(c.id);
  expect(store.getState()).toMatchObject({ status: "cannot-store", campaign: { name: "precious" } });
  store.getState().leave();
  await store.getState().open(other.id);
  await store.getState().open(c.id);
  expect(store.getState().campaign!.name).toBe("precious");
});

it("goes on saying it can't store until it can", async () => {
  const c = await stored(), store = await opened(c);
  full();
  store.getState().change(named("a")); await store.getState().flush();
  const said: string[] = [];
  store.subscribe((s) => said.push(s.status));
  store.getState().change(named("b")); await store.getState().flush();
  expect(new Set(said)).toEqual(new Set(["cannot-store"]));
});

it("forgets a deleted campaign altogether", async () => {
  const c = await stored(), store = await opened(c);
  store.getState().change(named("x")); store.getState().leave();
  await remove(c.id);
  expect(kept.size).toBe(0);
});

it("lists the rest when one has a date that can't be", async () => {
  await stored();
  await save({ ...newCampaign("odd"), updatedAt: 1e17 }, null);
  const all = await listCampaigns();
  expect(all).toHaveLength(2);
  for (const x of all) expect(() => new Date(x.updatedAt).toISOString()).not.toThrow();
});
