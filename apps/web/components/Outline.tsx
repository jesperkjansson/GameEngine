"use client";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { Ellipsis, Plus } from "lucide-react";
import { addChapter, addScene, moveScene, plain, removeChapter, removeScene, renameChapter, editScene, type Campaign, type Id } from "@gme/core";
import { Button, Menu, Row, TextField } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { markFresh } from "@/lib/fresh";
import { t } from "@/lib/i18n";
import { useNarrow } from "@/lib/media";
import { chapterName, sceneName } from "@/lib/names";
import { useCampaign } from "@/lib/store";
import s from "./Outline.module.css";

/** One step up or down, over the edge of a chapter too. */
function step(c: Campaign, id: Id, by: -1 | 1): Campaign {
  const at = c.chapters.findIndex((chapter) => chapter.sceneIds.includes(id));
  const chapter = c.chapters[at];
  if (!chapter) return c;
  const index = chapter.sceneIds.indexOf(id) + by;
  if (index >= 0 && index < chapter.sceneIds.length) return moveScene(c, id, chapter.id, index);
  const next = c.chapters[at + by];
  return next ? moveScene(c, id, next.id, by > 0 ? 0 : next.sceneIds.length) : c;
}

export function Outline() {
  const campaign = useCampaign((c) => c.campaign)!;
  const change = useCampaign((c) => c.change);
  const { scene: open, go } = useAddress();
  const narrow = useNarrow();
  const fields = useRef(new Map<Id, HTMLElement>());
  /** What to write in next, once it's on the page. */
  const next = useRef<Id | null>(null);
  useEffect(() => {
    const field = next.current && fields.current.get(next.current);
    if (field) {
      next.current = null;
      field.focus();
    }
  });
  const hold = (id: Id) => (el: HTMLElement | null) => void (el ? fields.current.set(id, el) : fields.current.delete(id));
  const order = campaign.chapters.flatMap((chapter) => chapter.sceneIds);

  function add(chapterId: Id, after?: Id) {
    let id = "";
    change((c) => {
      const added = addScene(c, chapterId);
      id = added.id;
      const at = after ? c.chapters.find((x) => x.id === chapterId)!.sceneIds.indexOf(after) + 1 : Infinity;
      return moveScene(added.campaign, id, chapterId, at);
    });
    if (narrow) {
      markFresh(id);
      go({ scene: id });
    } else next.current = id;
  }
  function remove(id: Id) {
    if (open === id) go({ scene: null }, "replace");
    change((c) => removeScene(c, id));
  }

  function onKey(e: KeyboardEvent, id: Id, chapterId: Id) {
    if (e.nativeEvent.isComposing) return;
    const scene = campaign.scenes[id]!;
    const at = order.indexOf(id);
    if (e.key === "Enter") add(chapterId, id);
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const by = e.key === "ArrowUp" ? -1 : 1;
      if (e.altKey) {
        change((c) => step(c, id, by));
        next.current = id;
      } else fields.current.get(order[at + by] ?? "")?.focus();
    } else if (e.key === "Backspace" && !scene.title && !scene.summary && !plain(scene.body) && order.length > 1 && !campaign.links.some((l) => l.from === id || l.to === id)) {
      next.current = order[at - 1] ?? order[at + 1]!;
      remove(id);
    } else return;
    e.preventDefault();
  }

  return (
    <section aria-label={t("outline")} className={s.outline}>
      {campaign.chapters.map((chapter, c) => (
        <div key={chapter.id} className={s.chapter}>
          <div className={s.head}>
            <div className={s.name}>
              <TextField
                look="bare"
                hideLabel
                inputRef={hold(chapter.id)}
                label={t("outline.chapter", { n: c + 1 })}
                placeholder={t("outline.chapter", { n: c + 1 })}
                value={chapter.title}
                onChange={(title) => change((x) => renameChapter(x, chapter.id, title), `chapter:${chapter.id}`)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  const first = chapter.sceneIds[0];
                  if (first && !narrow) fields.current.get(first)?.focus();
                  else add(chapter.id);
                }}
              />
            </div>
            {campaign.chapters.length > 1 && (
              <Menu
                label={t("more", { name: chapterName(campaign, c) })}
                icon={<Ellipsis />}
                items={[{ id: "delete", label: t("chapter.delete"), onAction: () => change((x) => removeChapter(x, chapter.id)) }]}
              />
            )}
          </div>
          <ol className={s.scenes}>
            {chapter.sceneIds.map((id) => {
              const n = order.indexOf(id) + 1;
              const more = (
                <Menu
                  label={t("more", { name: sceneName(campaign, id) })}
                  icon={<Ellipsis />}
                  items={[
                    { id: "up", label: t("scene.moveUp"), onAction: () => change((x) => step(x, id, -1)), isDisabled: n === 1 && c === 0 },
                    { id: "down", label: t("scene.moveDown"), onAction: () => change((x) => step(x, id, 1)), isDisabled: n === order.length && c === campaign.chapters.length - 1 },
                    ...campaign.chapters.flatMap((to, i) =>
                      to === chapter ? [] : [{ id: to.id, label: t("scene.moveTo", { name: chapterName(campaign, i) }), onAction: () => change((x) => moveScene(x, id, to.id, Infinity)) }],
                    ),
                    { id: "delete", label: t("scene.delete"), onAction: () => remove(id) },
                  ]}
                />
              );
              return (
                <li key={id} className={s.scene} data-open={open === id || undefined}>
                  {narrow ? (
                    <Row title={sceneName(campaign, id)} note={campaign.scenes[id]!.summary} onPress={() => go({ scene: id })} actions={more} />
                  ) : (
                    <>
                      <span className={s.number} aria-hidden="true">{n}</span>
                      <div className={s.name}>
                        <TextField
                          look="bare"
                          hideLabel
                          inputRef={hold(id)}
                          label={t("outline.scene", { n })}
                          placeholder={t("scene.untitled")}
                          value={campaign.scenes[id]!.title}
                          onChange={(title) => change((x) => editScene(x, id, { title }), `scene:${id}:title`)}
                          onFocus={() => go({ scene: id }, "replace")}
                          onKeyDown={(e) => onKey(e, id, chapter.id)}
                        />
                      </div>
                      {more}
                    </>
                  )}
                </li>
              );
            })}
          </ol>
          <Button kind="quiet" onPress={() => add(chapter.id)}><Plus aria-hidden />{t("outline.addScene")}</Button>
        </div>
      ))}
      <Button
        onPress={() => change((c) => {
          const added = addChapter(c, "");
          next.current = added.chapters.at(-1)!.id;
          return added;
        })}
      >
        {t("outline.addChapter")}
      </Button>
    </section>
  );
}
