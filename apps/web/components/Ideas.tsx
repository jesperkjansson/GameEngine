"use client";
import { useRef, useState } from "react";
import { Ellipsis } from "lucide-react";
import { addIdea, editIdea, ideaToScene, removeIdea, type Id } from "@gme/core";
import { Menu, TextField } from "@gme/ui";
import { t } from "@/lib/i18n";
import { useCampaign } from "@/lib/store";
import s from "./Ideas.module.css";

export function Ideas() {
  const ideas = useCampaign((c) => c.campaign!.ideas);
  const change = useCampaign((c) => c.change);
  /** The idea being written in the empty line. It's an idea like the others from its first letter, so it's kept and undone like them. */
  const [draft, setDraft] = useState<Id | null>(null);
  const written = ideas.find((idea) => idea.id === draft);
  /** One step to undo for each idea written. */
  const turn = useRef(0);

  function write(text: string) {
    const merge = `new-idea:${turn.current}`;
    if (written && !text) change((c) => removeIdea(c, written.id), merge);
    else if (written) change((c) => editIdea(c, written.id, text), merge);
    else if (text.trim()) change((c) => {
      const next = addIdea(c, text);
      setDraft(next.ideas.at(-1)!.id);
      return next;
    }, merge);
  }
  function done() {
    if (written && !written.text.trim()) write("");
    setDraft(null);
    turn.current++;
  }

  return (
    <section aria-labelledby="ideas" className={s.ideas}>
      <h2 id="ideas" className={s.title}>{t("ideas")}</h2>
      {ideas.filter((idea) => idea.id !== draft).map((idea, i) => (
        <div key={idea.id} className={s.idea} data-idea={idea.id}>
          <TextField look="bare" hideLabel multiline label={t("ideas.idea", { n: i + 1 })} value={idea.text} onChange={(next) => change((c) => editIdea(c, idea.id, next), `idea:${idea.id}`)} />
          <Menu
            label={t("more", { name: idea.text })}
            icon={<Ellipsis />}
            items={[
              { id: "scene", label: t("ideas.toScene"), onAction: () => change((c) => ideaToScene(c, idea.id, c.chapters.at(-1)!.id)) },
              { id: "delete", label: t("ideas.delete"), onAction: () => change((c) => removeIdea(c, idea.id)) },
            ]}
          />
        </div>
      ))}
      <TextField
        look="bare"
        hideLabel
        label={t("ideas.add")}
        placeholder={t("ideas.addHint")}
        value={written?.text ?? ""}
        onChange={write}
        onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && done()}
        onBlur={done}
      />
    </section>
  );
}
