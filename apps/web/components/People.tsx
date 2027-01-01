"use client";
import { useEffect, useMemo, useRef } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { KINDS, addEntity, editEntity, mentionsIn, own, removeEntity, rulesOf, type Id, type Kind } from "@gme/core";
import { Button, IconButton, Row, Select, TextField } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { markFresh, takeFresh } from "@/lib/fresh";
import { t } from "@/lib/i18n";
import { useNarrow } from "@/lib/media";
import { sceneName } from "@/lib/names";
import { useCampaign } from "@/lib/store";
import { SheetPart } from "./rules/Lazy";
import { Asks } from "./Asks";
import { TextEditor } from "./LazyTextEditor";
import s from "./People.module.css";

export function People() {
  const { entity } = useAddress();
  const open = useCampaign((c) => (own(c.campaign!.entities, entity) ? entity : null));
  const narrow = useNarrow();
  return (
    <div className={s.people}>
      {!(narrow && open) && <Everyone open={open} />}
      {open ? <About key={open} id={open} /> : !narrow && <p className={s.none}>{t("people.none")}</p>}
    </div>
  );
}

function Everyone({ open }: { open: Id | null }) {
  const entities = useCampaign((c) => c.campaign!.entities);
  const change = useCampaign((c) => c.change);
  const { go } = useAddress();
  const byKind = useMemo(() => {
    const all = Object.values(entities).toSorted((a, b) => a.name.localeCompare(b.name));
    return KINDS.map((kind) => ({ kind, all: all.filter((e) => e.kind === kind) }));
  }, [entities]);

  const add = (kind: Kind) =>
    change((c) => {
      const added = addEntity(c, kind, "");
      markFresh(added.id);
      go({ entity: added.id });
      return added.campaign;
    });
  return (
    <section aria-label={t("people.list")} className={s.list}>
      {byKind.map(({ kind, all }) => (
        <div key={kind}>
          <h2 className={s.kind}>{t(`kinds.${kind}`)}</h2>
          {all.map((e) => <Row key={e.id} title={e.name || t("entity.noName")} note={e.note} selected={open === e.id} onPress={() => go({ entity: e.id })} />)}
          <Button kind="quiet" onPress={() => add(kind)}><Plus aria-hidden />{t(`people.add.${kind}`)}</Button>
        </div>
      ))}
    </section>
  );
}

/** `key` it by the entity: each has its own editor. */
function About({ id }: { id: Id }) {
  const entity = useCampaign((c) => c.campaign!.entities[id])!;
  const change = useCampaign((c) => c.change);
  const hasRules = useCampaign((c) => !!rulesOf(c.campaign!));
  const { go } = useAddress();
  const name = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => void (takeFresh(id) && name.current?.focus()), [id]);
  const edit = (patch: Parameters<typeof editEntity>[2], part: string) => change((c) => editEntity(c, id, patch), `entity:${id}:${part}`);

  function remove() {
    go({ entity: null }, "replace");
    change((c) => removeEntity(c, id));
  }
  return (
    <div className={s.sheet} data-surface="paper">
    <section aria-label={t("entity")} className={s.about}>
      <div className={s.head}>
        <div className={s.name}>
          <TextField look="title" hideLabel inputRef={name} label={t("name")} placeholder={t("entity.noName")} value={entity.name} onChange={(next) => edit({ name: next }, "name")} />
        </div>
        <IconButton label={t("entity.close")} icon={<X />} onPress={() => go({ entity: null })} />
      </div>
      <TextField look="bare" hideLabel multiline label={t("entity.note")} placeholder={t("entity.noteHint")} value={entity.note} onChange={(note) => edit({ note }, "note")} />
      {/* A hero is opened for the sheet; anyone else to read who they are. */}
      {hasRules && entity.kind === "hero" && <SheetPart id={id} />}
      <Asks of={{ entity: id }} asks={entity.asks} body={entity.body}>
        <TextEditor label={t("entity.text")} placeholder={t("entity.textHint")} value={entity.body} onChange={(body) => edit({ body }, "body")} place={`entity:${id}:body`} />
      </Asks>
      {hasRules && entity.kind !== "hero" && <SheetPart id={id} />}
      <NamedIn id={id} />
      <div className={s.foot}>
        <Select label={t("entity.kind")} value={entity.kind} options={KINDS.map((kind) => ({ id: kind, label: t(`kind.${kind}`) }))} onChange={(kind) => edit({ kind: kind as Kind }, "kind")} />
        <Button kind="quiet" onPress={remove}><Trash2 aria-hidden />{t("entity.delete", { name: entity.name || t("entity.noName") })}</Button>
      </div>
    </section>
    </div>
  );
}

function NamedIn({ id }: { id: Id }) {
  const campaign = useCampaign((c) => c.campaign)!;
  const { go } = useAddress();
  const scenes = campaign.chapters.flatMap((chapter) => chapter.sceneIds).filter((x) => mentionsIn(campaign.scenes[x]!.body).includes(id));
  return (
    <div>
      <h2 className={s.heading} id="named-in">{t("entity.namedIn")}</h2>
      {scenes.length === 0 ? <p>{t("entity.nowhere")}</p> : (
        <ul className={s.scenes} aria-labelledby="named-in">
          {scenes.map((x) => <li key={x}><Row title={sceneName(campaign, x)} note={campaign.scenes[x]!.summary} onPress={() => go({ tab: null, scene: x })} /></li>)}
        </ul>
      )}
    </div>
  );
}
