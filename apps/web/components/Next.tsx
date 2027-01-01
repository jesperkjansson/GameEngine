"use client";
import { useEffect, useState } from "react";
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
  const [{ of, steps }, setFound] = useState<{ of: Campaign; steps: Step[] }>(() => ({ of: campaign, steps: nextSteps(campaign) }));
  const look = (c: Campaign) => setFound({ of: c, steps: nextSteps(c) });
  useEffect(() => {
    if (campaign === of) return;
    const timer = setTimeout(() => look(campaign), QUIET);
    return () => clearTimeout(timer);
  }, [campaign, of]);

  /** What is pressed here shows here at once. */
  function act(fn: (c: Campaign) => Campaign) {
    change(fn);
    look(useCampaign.getState().campaign!);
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
          actions: [[t("next.place"), () => act((c) => linkName(c, "place", step.name).campaign)], [t("next.person"), () => act((c) => linkName(c, "person", step.name).campaign)]],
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
        <ul className={s.steps}>
          {all.map(({ id, text, actions, no }) => {
            const dismiss = () => act((c) => hush(c, id));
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
