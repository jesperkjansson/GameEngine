import { useEffect, useRef, type FocusEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { dropAsk, plain, type Doc, type Id } from "@gme/core";
import { IconButton } from "@gme/ui";
import { t } from "@/lib/i18n";
import { useCampaign } from "@/lib/store";
import s from "./Asks.module.css";

type Props = { of: { scene: Id } | { entity: Id }; asks: string[] | undefined; body: Doc; /** The text they stand by. */ children: ReactNode };

/** What is still to decide here. Never a part of the text, and gone once the game master has written something. */
export function Asks({ of, asks, body, children }: Props) {
  const change = useCampaign((c) => c.change);
  const before = useRef(body);
  const list = useRef<HTMLUListElement>(null), text = useRef<HTMLDivElement>(null);
  /** What was put away last, so focus can go to what comes after it. */
  const gone = useRef<{ at: number; byKey: boolean } | null>(null);
  useEffect(() => {
    if (!gone.current) return;
    const { at, byKey } = gone.current, buttons = [...(list.current?.querySelectorAll("button") ?? [])];
    gone.current = null;
    if (buttons.length) buttons[Math.min(at, buttons.length - 1)]!.focus();
    // Not after a touch, where it would bring up the keyboard.
    else if (byKey) text.current!.querySelector<HTMLElement>("[contenteditable]")?.focus();
  }, [asks]);
  function onBlur(e: FocusEvent) {
    if (!asks?.length || e.currentTarget.contains(e.relatedTarget) || body === before.current || !plain(body)) return;
    // One step with what was written, when that was just now.
    change((c) => dropAsk(c, of), `${"scene" in of ? `scene:${of.scene}` : `entity:${of.entity}`}:body`);
  }
  return (
    <>
      {!!asks?.length && (
        <ul ref={list} aria-label={t("asks")} className={s.asks}>
          {asks.map((ask, i) => (
            <li key={ask} className={s.ask}>
              <span>{ask}</span>
              <IconButton label={t("asks.drop", { ask })} icon={<X />} onPress={({ pointerType }) => { gone.current = { at: i, byKey: pointerType === "keyboard" || pointerType === "virtual" }; change((c) => dropAsk(c, of, i)); }} />
            </li>
          ))}
        </ul>
      )}
      <div ref={text} onFocus={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) before.current = body; }} onBlur={onBlur}>{children}</div>
    </>
  );
}
