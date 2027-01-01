import { useRef, type FocusEvent, type ReactNode } from "react";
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
  function onBlur(e: FocusEvent) {
    if (!asks?.length || e.currentTarget.contains(e.relatedTarget) || body === before.current || !plain(body)) return;
    // One step with what was written, when that was just now.
    change((c) => dropAsk(c, of), `${"scene" in of ? `scene:${of.scene}` : `entity:${of.entity}`}:body`);
  }
  return (
    <>
      {!!asks?.length && (
        <ul aria-label={t("asks")} className={s.asks}>
          {asks.map((ask, i) => (
            <li key={ask} className={s.ask}>
              <span>{ask}</span>
              <IconButton label={t("asks.drop", { ask })} icon={<X />} onPress={() => change((c) => dropAsk(c, of, i))} />
            </li>
          ))}
        </ul>
      )}
      <div onFocus={() => void (before.current = body)} onBlur={onBlur}>{children}</div>
    </>
  );
}
