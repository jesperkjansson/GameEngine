"use client";
import { STYLES } from "@gme/styles";
import { Card, StyleRoot } from "@gme/ui";
import { t, type MessageKey } from "@/lib/i18n";
import { useCampaign } from "@/lib/store";
import s from "./StylePicker.module.css";

const ABOUT: Record<string, MessageKey> = { paper: "style.paper", pixel: "style.pixel" };

export function StylePicker() {
  const chosen = useCampaign((c) => c.campaign!.styleId);
  const change = useCampaign((c) => c.change);
  return (
    <section className={s.page}>
      <p className={s.about}>{t("style.about")}</p>
      <div className={s.styles}>
        {STYLES.map((style) => (
          // Each card is in its own style, so it's seen before it's chosen.
          <StyleRoot key={style.id} style={style}>
            <div className={s.sample}>
              <Card
                title={style.name}
                text={ABOUT[style.id] && t(ABOUT[style.id]!)}
                footer={style.id === chosen ? t("style.chosen") : t("style.choose")}
                selected={style.id === chosen}
                onPress={() => change((c) => ({ ...c, styleId: style.id }))}
              />
            </div>
          </StyleRoot>
        ))}
      </div>
    </section>
  );
}
