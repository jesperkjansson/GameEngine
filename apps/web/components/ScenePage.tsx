"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { addLink, addScene, editLink, editScene, mentionsIn, own, removeLink, type Id } from "@gme/core";
import { Button, IconButton, Row, Select, TextField } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { takeFresh } from "@/lib/fresh";
import { t } from "@/lib/i18n";
import { sceneName } from "@/lib/names";
import { useCampaign } from "@/lib/store";
import { Asks } from "./Asks";
import { TextEditor } from "./LazyTextEditor";
import s from "./ScenePage.module.css";

/** `key` it by the scene: each has its own editor. */
export function ScenePage({ id }: { id: Id }) {
  const scene = useCampaign((c) => c.campaign!.scenes[id])!;
  const change = useCampaign((c) => c.change);
  const { go } = useAddress();
  const title = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => void (takeFresh(id) && title.current?.focus()), [id]);
  const edit = (patch: Parameters<typeof editScene>[2], part: string) => change((c) => editScene(c, id, patch), `scene:${id}:${part}`);

  return (
    <section aria-label={t("scene")} className={s.scene}>
      <div className={s.head}>
        <div className={s.title}>
          <TextField look="title" hideLabel inputRef={title} label={t("scene.title")} placeholder={t("scene.untitled")} value={scene.title} onChange={(title) => edit({ title }, "title")} />
        </div>
        <IconButton label={t("scene.close")} icon={<X />} onPress={() => go({ scene: null })} />
      </div>
      <TextField look="bare" hideLabel multiline label={t("scene.summary")} placeholder={t("scene.summaryHint")} value={scene.summary} onChange={(summary) => edit({ summary }, "summary")} />
      <Asks of={{ scene: id }} asks={scene.asks} body={scene.body}>
        <TextEditor label={t("scene.text")} placeholder={t("scene.textHint")} value={scene.body} onChange={(body) => edit({ body }, "body")} place={`scene:${id}:body`} />
      </Asks>
      <InHere id={id} />
      <LeadsTo id={id} />
    </section>
  );
}

function InHere({ id }: { id: Id }) {
  const campaign = useCampaign((c) => c.campaign)!;
  const { go } = useAddress();
  const here = mentionsIn(campaign.scenes[id]!.body).flatMap((who) => own(campaign.entities, who) ?? []);
  if (!here.length) return null;
  return (
    <div>
      <h2 className={s.heading} id="in-here">{t("scene.inHere")}</h2>
      <ul className={s.list} aria-labelledby="in-here">
        {here.map((e) => (
          <li key={e.id}><Row title={e.name} note={e.note || t(`kind.${e.kind}`)} onPress={() => go({ tab: "people", entity: e.id })} /></li>
        ))}
      </ul>
    </div>
  );
}

function LeadsTo({ id }: { id: Id }) {
  const campaign = useCampaign((c) => c.campaign)!;
  const change = useCampaign((c) => c.change);
  const { go } = useAddress();
  const fresh = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [added, setAdded] = useState<Id | null>(null);
  useEffect(() => void (added && fresh.current?.focus()), [added]);

  const ways = campaign.links.filter((l) => l.from === id);
  const taken = new Set([id, ...ways.map((l) => l.to)]);
  const others = campaign.chapters.flatMap((chapter) => chapter.sceneIds).filter((x) => !taken.has(x));

  function lead(to: string) {
    if (!to) return;
    let target = to;
    change((c) => {
      if (to !== "new") return addLink(c, id, to);
      const made = addScene(c, c.chapters.find((chapter) => chapter.sceneIds.includes(id))!.id);
      target = made.id;
      return addLink(made.campaign, id, made.id);
    });
    setAdded(target);
  }
  return (
    <div className={s.ways}>
      <Select
        label={t("scene.leadsTo")}
        value=""
        options={[{ id: "", label: t("scene.choose") }, { id: "new", label: t("scene.new") }, ...others.map((x) => ({ id: x, label: sceneName(campaign, x) }))]}
        onChange={lead}
      />
      {ways.map((way) => {
        const name = sceneName(campaign, way.to);
        return (
          <div key={way.id} className={s.way}>
            <div className={s.to}>
              <Button kind="quiet" aria-label={t("scene.open", { name })} onPress={() => go({ scene: way.to })}>{name}</Button>
              <IconButton label={t("scene.unlink", { name })} icon={<X />} onPress={() => change((c) => removeLink(c, way.id))} />
            </div>
            <TextField
              look="bare"
              hideLabel
              label={t("scene.when", { name })}
              placeholder={t("scene.whenHint")}
              value={way.when}
              inputRef={way.to === added ? fresh : undefined}
              onChange={(when) => change((c) => editLink(c, way.id, when), `link:${way.id}`)}
            />
          </div>
        );
      })}
    </div>
  );
}
