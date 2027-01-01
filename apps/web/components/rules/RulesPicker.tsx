"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { addEntity, chooseRules, own, rulesOf } from "@gme/core";
import { SETS, loadSet, type Rules, type SetId } from "@gme/rules";
import { Button, Card, Notice } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { markFresh } from "@/lib/fresh";
import { t } from "@/lib/i18n";
import { tr } from "@/lib/rulesWords";
import { useCampaign } from "@/lib/store";
import s from "./RulesPicker.module.css";

export function RulesPicker() {
  const campaign = useCampaign((c) => c.campaign)!;
  const change = useCampaign((c) => c.change);
  const { go } = useAddress();
  const [failed, setFailed] = useState(false);
  const rules = rulesOf(campaign), chosen = rules?.id ?? null;

  async function choose(id: string | null) {
    setFailed(false);
    if (id === chosen) return;
    // The campaign's own copy comes first: it may have been changed.
    const mine = own(campaign.rules ?? {}, id);
    try {
      const next = id === null ? null : mine ?? (await loadSet(id as SetId));
      change((c) => chooseRules(c, next));
    } catch {
      setFailed(true);
    }
  }
  function addHero() {
    change((c) => {
      const added = addEntity(c, "hero", "");
      markFresh(added.id);
      go({ tab: "people", entity: added.id });
      return added.campaign;
    });
  }
  const ours = new Set<string>(SETS.map((x) => x.id));
  const cards = [
    { id: null, name: tr("rules.none"), about: tr("rules.noneAbout"), from: "" },
    ...SETS.map((x) => ({ id: x.id as string, name: own(campaign.rules ?? {}, x.id)?.name ?? x.name, about: x.about, from: tr("rules.from", { by: x.by, licence: x.licence }) })),
    ...Object.values(campaign.rules ?? {}).filter((r) => !ours.has(r.id)).map((r) => ({ id: r.id, name: r.name, about: r.about, from: tr("rules.from", { by: r.credits[0]!.author, licence: r.licence }) })),
  ];
  return (
    <section className={s.page}>
      <p className={s.about}>{tr("rules.about")}</p>
      {failed && <Notice kind="problem">{tr("rules.cannotFetch")}</Notice>}
      <div className={s.cards}>
        {cards.map((card) => (
          <Card
            key={card.id ?? ""}
            title={card.name}
            text={card.about}
            footer={<>{card.from && <span className={s.from}>{card.from}</span>}<span>{card.id === chosen ? tr("rules.chosen") : tr("rules.choose")}</span></>}
            selected={card.id === chosen}
            onPress={() => void choose(card.id)}
          />
        ))}
      </div>
      {rules && <Chosen rules={rules} onAddHero={addHero} />}
    </section>
  );
}

function Chosen({ rules, onAddHero }: { rules: Rules; onAddHero: () => void }) {
  return (
    <section aria-labelledby="chosen-rules" className={s.chosen}>
      <h2 id="chosen-rules" className={s.title}>{rules.name}</h2>
      <p>{tr("rules.now")}</p>
      <div><Button onPress={onAddHero}><Plus aria-hidden />{t("people.add.hero")}</Button></div>
      <ul className={s.credits}>
        {rules.credits.map((c) => (
          <li key={c.what}>
            {/^https:\/\//.test(c.source) ? <a href={c.source}>{c.what}</a> : c.what}{` ${t("credits.by", { author: c.author, licence: c.licence })}`}
            {(c.notice || c.changes) && <p>{`${c.notice ?? ""} ${c.changes ?? ""}`}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
