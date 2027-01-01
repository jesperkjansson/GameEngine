"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { search, type Found } from "@gme/core";
import { Dialog, IconButton, Row, TextField } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { t } from "@/lib/i18n";
import { useCampaign } from "@/lib/store";
import s from "./SearchBox.module.css";

const kindName = (kind: Found["kind"]) => (kind === "scene" ? t("search.scene") : kind === "idea" ? t("search.idea") : t(`kind.${kind}`));

export function SearchBox() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const keys = (e: globalThis.KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      setOpen(true);
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, []);
  return (
    <>
      <IconButton label={t("search")} icon={<Search />} onPress={() => setOpen(true)} />
      <Dialog title={t("search")} isOpen={open} onClose={() => setOpen(false)}>
        <Results onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

function Results({ onDone }: { onDone: () => void }) {
  const [query, setQuery] = useState("");
  const campaign = useCampaign((c) => c.campaign)!;
  const { go } = useAddress();
  const rows = useRef<HTMLUListElement>(null);
  const found = search(campaign, query);

  function open({ kind, id }: Found) {
    onDone();
    if (kind === "scene") go({ tab: null, scene: id });
    else if (kind !== "idea") go({ tab: "people", entity: id });
    else {
      go({ tab: null, scene: null, view: null });
      // Once the dialog has closed and given focus back.
      setTimeout(() => document.querySelector<HTMLElement>(`[data-idea="${CSS.escape(id)}"] textarea`)?.focus(), 250);
    }
  }
  /** Arrows walk from the field through what was found. */
  function onKeyDown(e: KeyboardEvent) {
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const stops = [e.currentTarget.querySelector("input"), ...(rows.current?.querySelectorAll("button") ?? [])];
    stops[stops.indexOf(document.activeElement as HTMLInputElement) + by]?.focus();
  }
  return (
    <div className={s.search} onKeyDown={onKeyDown}>
      <TextField
        autoFocus
        hideLabel
        label={t("search")}
        placeholder={t("search.hint")}
        value={query}
        onChange={setQuery}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          // Or the same key press would land on the button that gets focus back, and open this again.
          e.preventDefault();
          if (found[0]) open(found[0]);
        }}
      />
      <p role="status" className={s.none}>{query.trim() && !found.length ? t("search.none") : ""}</p>
      {found.length > 0 && (
        <ul ref={rows} aria-label={t("search.results")} className={s.found}>
          {found.map((f) => (
            <li key={`${f.kind}${f.id}`}>
              <Row title={f.title || t("scene.untitled")} note={[kindName(f.kind), f.extract].filter(Boolean).join(": ")} onPress={() => open(f)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
