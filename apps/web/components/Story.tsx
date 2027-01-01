"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { t } from "@/lib/i18n";
import { useNarrow } from "@/lib/media";
import { useCampaign } from "@/lib/store";
import { Outline } from "./Outline";
import { ScenePage } from "./ScenePage";
import s from "./Story.module.css";

const Board = dynamic(() => import("./Board").then((m) => m.Board), { ssr: false });

export function Story() {
  const { scene } = useAddress();
  const open = useCampaign((c) => (scene && c.campaign!.scenes[scene] ? scene : null));
  const narrow = useNarrow();
  const [view, setView] = useState<"outline" | "board">("outline");

  if (narrow) {
    if (open) return <ScenePage key={open} id={open} />;
    return (
      <>
        <div className={s.switch}>
          {(["outline", "board"] as const).map((v) => <Button key={v} kind="quiet" pressed={view === v} onPress={() => setView(v)}>{t(v)}</Button>)}
        </div>
        {view === "outline" ? <Outline /> : <div className={s.tall}><Board /></div>}
      </>
    );
  }
  return (
    <div className={s.story} data-open={!!open || undefined}>
      <div className={s.outline}><Outline /></div>
      <div className={s.board}><Board /></div>
      {open && <div className={s.scene}><ScenePage key={open} id={open} /></div>}
    </div>
  );
}
