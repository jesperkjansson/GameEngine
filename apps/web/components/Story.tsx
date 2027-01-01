"use client";
import { useEffect } from "react";
import { own } from "@gme/core";
import { Button } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { t } from "@/lib/i18n";
import { useNarrow } from "@/lib/media";
import { useCampaign } from "@/lib/store";
import { Board } from "./LazyBoard";
import { fetchTextEditor } from "./LazyTextEditor";
import { Next } from "./Next";
import { Outline } from "./Outline";
import { ScenePage } from "./ScenePage";
import s from "./Story.module.css";

export function Story() {
  const { scene, view, go } = useAddress();
  const open = useCampaign((c) => (own(c.campaign!.scenes, scene) ? scene : null));
  const narrow = useNarrow();

  // Sooner or later a scene is opened; the editor is fetched once the page is there.
  useEffect(() => {
    const timer = setTimeout(fetchTextEditor, 1000);
    return () => clearTimeout(timer);
  }, []);

  if (narrow) {
    if (open) return <div className={s.alone} data-surface="paper"><ScenePage key={open} id={open} /></div>;
    return (
      <>
        <div className={s.switch}>
          {(["outline", "board"] as const).map((v) => <Button key={v} kind="quiet" pressed={view === v} onPress={() => go({ view: v === "board" ? v : null }, "replace")}>{t(v)}</Button>)}
        </div>
        {view === "outline" ? <><Outline /><Next /></> : <div className={s.tall}><Board /></div>}
      </>
    );
  }
  return (
    <div className={s.story} data-open={!!open || undefined}>
      <div className={s.side}><div className={s.outline}><Outline /></div><Next /></div>
      <div className={s.board}><Board /></div>
      {open && <div className={s.scene} data-surface="paper"><div className={s.scroll}><ScenePage key={open} id={open} /></div></div>}
    </div>
  );
}
