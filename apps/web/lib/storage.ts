import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { parseCampaign, type Campaign, type Id } from "@gme/core";

/** Campaigns in the browser's own database. Nothing here leaves the computer. */

interface Shape extends DBSchema {
  campaigns: { key: Id; value: Campaign };
}
let opening: Promise<IDBPDatabase<Shape>> | null = null;

function db() {
  opening ??= openDB<Shape>("gme", 1, {
    upgrade: (d) => void d.createObjectStore("campaigns", { keyPath: "id" }),
    terminated: closeStorage,
  }).catch((e: unknown) => {
    opening = null;
    throw e;
  });
  return opening;
}

export function closeStorage() {
  void opening?.then((d) => d.close(), () => {});
  opening = null;
}

export type Listed = Pick<Campaign, "id" | "name" | "updatedAt" | "styleId"> & { scenes: number };

export async function listCampaigns(): Promise<Listed[]> {
  const all = await (await db()).getAll("campaigns");
  return all
    // Not checked as a whole, as that takes long; but a date that can't be shown would hide them all.
    .map(({ id, name, updatedAt, styleId, scenes }) => ({ id, name, updatedAt: Number.isNaN(new Date(updatedAt).getTime()) ? 0 : updatedAt, styleId, scenes: Object.keys(scenes ?? {}).length }))
    .toSorted((a, b) => b.updatedAt - a.updatedAt);
}

export async function load(id: Id): Promise<Campaign | null> {
  const found = parseCampaign(await (await db()).get("campaigns", id));
  return found.ok ? found.campaign : null;
}

export async function remove(id: Id): Promise<void> {
  await (await db()).delete("campaigns", id);
  forgetUnsaved(id);
}

/**
 * The last words before a page goes. The database answers too late for them, so
 * they're put in the browser's other, smaller storage, which writes at once.
 * `known`: what the stored campaign may have been last changed, for these to belong on top of it.
 */
export type Unsaved = { known: (number | null)[]; campaign: Campaign };
const unsavedKey = (id: Id) => `gme-unsaved:${id}`;

export function keepUnsaved(unsaved: Unsaved) {
  try {
    localStorage.setItem(unsavedKey(unsaved.campaign.id), JSON.stringify(unsaved));
  } catch {
    // Full or not allowed. The database may still make it.
  }
}
export function unsavedOf(id: Id): Unsaved | null {
  try {
    const { known, campaign } = JSON.parse(localStorage.getItem(unsavedKey(id)) ?? "null") as Unsaved;
    const read = parseCampaign(campaign);
    return read.ok && Array.isArray(known) ? { known, campaign: read.campaign } : null;
  } catch {
    return null;
  }
}
export function forgetUnsaved(id: Id) {
  try {
    localStorage.removeItem(unsavedKey(id));
  } catch {
    // Not allowed: then there is nothing there either.
  }
}

/** `known` is when the campaign was last changed as far as the writer knows; null for a new one. */
export async function save(c: Campaign, known: number | null): Promise<"saved" | "newer-elsewhere" | "cannot-store"> {
  try {
    // Looked at and written in one go, so no other tab can come between.
    const tx = (await db()).transaction("campaigns", "readwrite");
    const there = await tx.store.get(c.id);
    if (there && there.updatedAt !== known) {
      await tx.done;
      return "newer-elsewhere";
    }
    await Promise.all([tx.store.put(c), tx.done]);
    return "saved";
  } catch {
    return "cannot-store";
  }
}
