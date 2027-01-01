"use client";
import { useState } from "react";
import { Ellipsis } from "lucide-react";
import { addIdea, editIdea, ideaToScene, removeIdea } from "@gme/core";
import { Menu, TextField } from "@gme/ui";
import { t } from "@/lib/i18n";
import { useCampaign } from "@/lib/store";
import s from "./Ideas.module.css";

export function Ideas() {
  const ideas = useCampaign((c) => c.campaign!.ideas);
  const change = useCampaign((c) => c.change);
  const [text, setText] = useState("");

  return (
    <section aria-labelledby="ideas" className={s.ideas}>
      <h2 id="ideas" className={s.title}>{t("ideas")}</h2>
      {ideas.map((idea, i) => (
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
        value={text}
        onChange={setText}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing || !text.trim()) return;
          change((c) => addIdea(c, text.trim()));
          setText("");
        }}
        onBlur={() => {
          // Leaving the field keeps what was written: an idea is easily lost.
          if (text.trim()) change((c) => addIdea(c, text.trim()));
          setText("");
        }}
      />
    </section>
  );
}
