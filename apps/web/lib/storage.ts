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
    .map(({ id, name, updatedAt, styleId, scenes }) => ({ id, name, updatedAt, styleId, scenes: Object.keys(scenes ?? {}).length }))
    .toSorted((a, b) => b.updatedAt - a.updatedAt);
}

export async function load(id: Id): Promise<Campaign | null> {
  const found = parseCampaign(await (await db()).get("campaigns", id));
  return found.ok ? found.campaign : null;
}

export async function remove(id: Id): Promise<void> {
  await (await db()).delete("campaigns", id);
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
