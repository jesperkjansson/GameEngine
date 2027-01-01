"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { addEntity, hush, linkName, nextSteps, type Campaign, type Kind, type Step } from "@gme/core";
import { Button, IconButton } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { markFresh } from "@/lib/fresh";
import { t } from "@/lib/i18n";
import { sceneName } from "@/lib/names";
import { useCampaign } from "@/lib/store";
import s from "./Next.module.css";

/** How long it has to be quiet before the story is looked through, so that it never gets in the way of writing. */
const QUIET = 400;

/** The next useful things to do, found by plain rules. */
export function Next() {
  const campaign = useCampaign((c) => c.campaign)!;
  const change = useCampaign((c) => c.change);
  const { go } = useAddress();
  /** `at`: where something was pressed that is gone now, so focus can go to what took its place. */
  const [found, setFound] = useState<{ of: Campaign; steps: Step[]; at?: number | undefined }>(() => ({ of: campaign, steps: nextSteps(campaign) }));
  const { of, steps } = found;
  const look = (c: Campaign, at?: number) => setFound({ of: c, steps: nextSteps(c), at });
  useEffect(() => {
    if (campaign === of) return;
    const timer = setTimeout(() => look(campaign), QUIET);
    return () => clearTimeout(timer);
  }, [campaign, of]);

  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const rows = list.current?.children;
    if (found.at !== undefined && rows?.length) rows[Math.min(found.at, rows.length - 1)]!.querySelector("button")!.focus();
  }, [found]);

  /** What is pressed here shows here at once. */
  function act(fn: (c: Campaign) => Campaign, at?: number) {
    change(fn);
    look(useCampaign.getState().campaign!, at);
  }
  const add = (kind: Kind) => act((c) => {
    const added = addEntity(c, kind, "");
    markFresh(added.id);
    go({ tab: "people", entity: added.id });
    return added.campaign;
  });
  const about = (entity: string) => go({ tab: "people", entity });

  /** What it says, and what can be done about it. Nothing, if what it's about has gone since. */
  function say(step: Step): { text: string; actions: [string, () => void][]; no?: string } | null {
    switch (step.type) {
      case "name":
        return {
          text: t("next.name", { name: step.name, n: step.times }),
          actions: [[t("next.place"), () => act((c) => linkName(c, "place", step.name).campaign, 0)], [t("next.person"), () => act((c) => linkName(c, "person", step.name).campaign, 0)]],
          no: t("next.no"),
        };
      case "wants":
      case "unfound": {
        const name = campaign.entities[step.entity]?.name;
        if (name === undefined) return null;
        const words = { name: name || t("entity.noName") };
        return step.type === "wants"
          ? { text: t("next.wants", { ...words, n: step.scenes }), actions: [[t("next.write"), () => about(step.entity)]] }
          : { text: t("next.unfound", words), actions: [[t("next.open"), () => about(step.entity)]] };
      }
      case "unreached":
        return campaign.scenes[step.scene] ? { text: t("next.unreached", { name: sceneName(campaign, step.scene) }), actions: [[t("next.open"), () => go({ scene: step.scene })]] } : null;
      case "nobody":
        return { text: t("next.nobody"), actions: [[t("next.addPerson"), () => add("person")]] };
      case "nowhere":
        return { text: t("next.nowhere"), actions: [[t("next.addPlace"), () => add("place")]] };
    }
  }
  const all = campaign.quiet?.includes("*") ? [] : steps.flatMap((step) => { const said = say(step); return said ? [{ ...said, id: step.id }] : []; });
  if (!all.length) return null;
  return (
    <section aria-label={t("next")} className={s.next}>
      <details open>
        <summary className={s.title}>{t("next")}</summary>
        <ul ref={list} className={s.steps}>
          {all.map(({ id, text, actions, no }, i) => {
            const dismiss = () => act((c) => hush(c, id), i);
            return (
              <li key={id} className={s.step}>
                <p>{text}</p>
                <div className={s.actions}>
                  {actions.map(([label, onPress]) => <Button key={label} onPress={onPress}>{label}</Button>)}
                  {no ? <Button kind="quiet" onPress={dismiss}>{no}</Button> : <IconButton label={t("next.notThis")} icon={<X />} onPress={dismiss} />}
                </div>
              </li>
            );
          })}
        </ul>
      </details>
    </section>
  );
}
