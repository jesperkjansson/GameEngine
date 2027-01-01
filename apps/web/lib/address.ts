"use client";
import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

export type Tab = "story" | "people" | "style";
type Place = { tab?: Tab | null; scene?: string | null; entity?: string | null };

/** What is open is kept in the address, so Back, reload and bookmarks work. */
export function useAddress() {
  const params = useSearchParams();
  const tab = params.get("tab");
  /** null takes something out of the address; what isn't named stays. */
  const go = useCallback((place: Place, how: "push" | "replace" = "push") => {
    const next = new URLSearchParams(location.search);
    for (const [key, value] of Object.entries(place)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const search = `?${next}`;
    if (search !== location.search) history[how === "push" ? "pushState" : "replaceState"](null, "", search);
  }, []);
  return {
    id: params.get("id") ?? "",
    tab: (tab === "people" || tab === "style" ? tab : "story") as Tab,
    scene: params.get("scene"),
    entity: params.get("entity"),
    go,
  };
}
