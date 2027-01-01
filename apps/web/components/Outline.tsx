"use client";
import { memo, useCallback, useEffect, useMemo, useRef, type KeyboardEvent } from "react";
import { Ellipsis, Plus } from "lucide-react";
import { addChapter, addScene, editScene, moveScene, plain, removeChapter, removeScene, renameChapter, type Campaign, type Chapter, type Id } from "@gme/core";
import { Button, Menu, Row, TextField } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { markFresh } from "@/lib/fresh";
import { t } from "@/lib/i18n";
import { useNarrow } from "@/lib/media";
import { chapterName } from "@/lib/names";
import { useCampaign } from "@/lib/store";
import { Ideas } from "./Ideas";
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

const campaignNow = () => useCampaign.getState().campaign!;
const change = (...args: Parameters<ReturnType<typeof useCampaign.getState>["change"]>) => useCampaign.getState().change(...args);
const orderOf = (c: Campaign) => c.chapters.flatMap((chapter) => chapter.sceneIds);
const isBare = (c: Campaign, id: Id) => {
  const { title, summary, body } = c.scenes[id]!;
  return !title && !summary && !plain(body) && !c.links.some((l) => l.from === id || l.to === id);
};

/** What a row can do. It never changes, so a row is only drawn again when its own scene does. */
type Actions = {
  hold: (id: Id, el: HTMLElement | null) => void;
  open: (id: Id, how: "push" | "replace") => void;
  remove: (id: Id) => void;
  key: (e: KeyboardEvent, id: Id, chapterId: Id) => void;
};

export function Outline() {
  const chapters = useCampaign((c) => c.campaign!.chapters);
  const { scene: open, go } = useAddress();
  const narrow = useNarrow();
  const fields = useRef(new Map<Id, HTMLElement>());
  /** What to write in next, once it's on the page. */
  const next = useRef<Id | null>(null);
  useEffect(() => {
    const field = next.current && fields.current.get(next.current);
    next.current = null; // now or not at all: later, someone may be writing elsewhere
    if (field) field.focus();
  });

  const add = useCallback((chapterId: Id, after?: Id) => {
    change((c) => {
      const added = addScene(c, chapterId);
      if (narrow) {
        markFresh(added.id);
        go({ scene: added.id });
      } else next.current = added.id;
      const at = after ? c.chapters.find((x) => x.id === chapterId)!.sceneIds.indexOf(after) + 1 : Infinity;
      return moveScene(added.campaign, added.id, chapterId, at);
    });
  }, [narrow, go]);

  const actions = useMemo<Actions>(() => ({
    hold: (id, el) => void (el ? fields.current.set(id, el) : fields.current.delete(id)),
    open: (id, how) => go({ scene: id }, how),
    remove(id) {
      if (new URLSearchParams(location.search).get("scene") === id) go({ scene: null }, "replace");
      change((c) => removeScene(c, id));
    },
    key(e, id, chapterId) {
      if (e.nativeEvent.isComposing) return;
      const c = campaignNow(), order = orderOf(c), at = order.indexOf(id);
      if (e.key === "Enter") add(chapterId, id);
      else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        const by = e.key === "ArrowUp" ? -1 : 1;
        if (e.altKey) {
          const moved = step(c, id, by);
          if (moved !== c) {
            next.current = id;
            change(() => moved);
          }
        } else fields.current.get(order[at + by] ?? "")?.focus();
      } else if (e.key === "Backspace" && order.length > 1 && isBare(c, id)) {
        next.current = order[at - 1] ?? order[at + 1]!;
        actions.remove(id);
      } else return;
      e.preventDefault();
    },
  }), [go, add]);

  let n = 0;
  return (
    <section aria-label={t("outline")} className={s.outline}>
      {chapters.map((chapter, c) => (
        <div key={chapter.id} className={s.chapter}>
          <div className={s.head}>
            <div className={s.name}>
              <TextField
                look="bare"
                hideLabel
                inputRef={(el) => actions.hold(chapter.id, el)}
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
            {chapters.length > 1 && (
              <Menu
                label={t("more", { name: chapterName(chapters, c) })}
                icon={<Ellipsis />}
                items={[{ id: "delete", label: t("chapter.delete"), onAction: () => change((x) => removeChapter(x, chapter.id)) }]}
              />
            )}
          </div>
          <ol className={s.scenes}>
            {chapter.sceneIds.map((id) => <Scene key={id} id={id} n={++n} chapter={c} chapters={chapters} isOpen={open === id} narrow={narrow} actions={actions} />)}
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
      <Ideas />
    </section>
  );
}

type SceneProps = { id: Id; n: number; chapter: number; chapters: Chapter[]; isOpen: boolean; narrow: boolean; actions: Actions };

const Scene = memo(function Scene({ id, n, chapter, chapters, isOpen, narrow, actions }: SceneProps) {
  const title = useCampaign((c) => c.campaign!.scenes[id]?.title ?? "");
  const summary = useCampaign((c) => c.campaign!.scenes[id]?.summary);
  const name = title || t("scene.untitled");
  const here = chapters[chapter]!;
  const hold = useCallback((el: HTMLElement | null) => actions.hold(id, el), [actions, id]);

  const more = (
    <Menu
      label={t("more", { name })}
      icon={<Ellipsis />}
      items={[
        { id: "up", label: t("scene.moveUp"), onAction: () => change((c) => step(c, id, -1)), isDisabled: chapter === 0 && here.sceneIds[0] === id },
        { id: "down", label: t("scene.moveDown"), onAction: () => change((c) => step(c, id, 1)), isDisabled: chapter === chapters.length - 1 && here.sceneIds.at(-1) === id },
        ...chapters.flatMap((to, i) =>
          i === chapter ? [] : [{ id: to.id, label: t("scene.moveTo", { name: chapterName(chapters, i) }), onAction: () => change((c) => moveScene(c, id, to.id, Infinity)) }],
        ),
        { id: "delete", label: t("scene.delete"), onAction: () => actions.remove(id) },
      ]}
    />
  );
  return (
    <li className={s.scene} data-open={isOpen || undefined}>
      {narrow ? (
        <Row title={name} note={summary} onPress={() => actions.open(id, "push")} actions={more} />
      ) : (
        <>
          <span className={s.number} aria-hidden="true">{n}</span>
          <div className={s.name}>
            <TextField
              look="bare"
              hideLabel
              inputRef={hold}
              label={t("outline.scene", { n })}
              placeholder={t("scene.untitled")}
              value={title}
              onChange={(next) => change((c) => editScene(c, id, { title: next }), `scene:${id}:title`)}
              onFocus={() => actions.open(id, "replace")}
              onKeyDown={(e) => actions.key(e, id, here.id)}
            />
          </div>
          {more}
        </>
      )}
    </li>
  );
});
