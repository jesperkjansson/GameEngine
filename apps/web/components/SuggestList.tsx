"use client";
import { useEffect, useId } from "react";
import type { Editor } from "@tiptap/react";
import { Frame } from "@gme/ui";
import { useStore } from "zustand";
import { t } from "@/lib/i18n";
import type { Suggest } from "@/lib/suggest";
import s from "./SuggestList.module.css";

const ROOM = 280;

export function SuggestList({ suggest, editor }: { suggest: Suggest; editor: Editor }) {
  const { items, at, rect, pick } = useStore(suggest.store);
  const id = useId();
  const open = items.length > 0 && !!rect;

  // The cursor stays in the text; this tells a screen reader which name is at hand.
  useEffect(() => {
    const text = editor.view.dom;
    if (!open) return;
    text.setAttribute("aria-controls", id);
    text.setAttribute("aria-activedescendant", `${id}-${at}`);
    document.getElementById(`${id}-${at}`)?.scrollIntoView({ block: "nearest" });
    return () => {
      text.removeAttribute("aria-controls");
      text.removeAttribute("aria-activedescendant");
    };
  }, [editor, open, id, at]);

  if (!open) return null;
  const height = window.visualViewport?.height ?? innerHeight;
  const above = rect.bottom + ROOM > height && rect.top > height - rect.bottom;
  return (
    <Frame
      className={s.list}
      style={{ left: `clamp(8px, ${rect.left}px, calc(100vw - 17em - 8px))`, ...(above ? { bottom: innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }) }}
    >
      <ul role="listbox" id={id} aria-label={t("text.names")} className={s.items} style={{ maxHeight: Math.max(120, Math.min(ROOM, above ? rect.top - 16 : height - rect.bottom - 16)) }}>
        {items.map((item, i) => (
          // Keyboard: see onKeyDown in lib/suggest.ts, as the cursor never leaves the text.
          <li key={item.key} id={`${id}-${i}`} role="option" aria-selected={i === at} className={s.item} onPointerDown={(e) => e.preventDefault()} onClick={() => pick?.(item)}>
            <span>{item.label}</span>
            {item.note && <span className={s.note} aria-hidden="true">{item.note}</span>}
          </li>
        ))}
      </ul>
    </Frame>
  );
}
