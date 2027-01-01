"use client";
import { ArrowLeft } from "lucide-react";
import { STYLES, paper } from "@gme/styles";
import { t } from "@/lib/i18n";
import type { Package } from "@/lib/packages";
import { Page } from "./Page";
import { TextLink } from "./TextLink";
import s from "./Credits.module.css";

export function Credits({ packages }: { packages: Package[] }) {
  return (
    <Page style={paper}>
      <main className={s.main}>
        <TextLink href="/"><ArrowLeft aria-hidden />{t("campaigns.all")}</TextLink>
        <h1 className={s.title}>{t("credits.title")}</h1>
        <p>{t("credits.own")}</p>
        {STYLES.map((style) => (
          <section key={style.id} className={s.part}>
            <h2>{t("credits.style", { name: style.name })}</h2>
            <ul className={s.list}>
              {style.credits.map((c) => <li key={c.what}><a href={c.source}>{c.what}</a>{` ${t("credits.by", { author: c.author, licence: c.licence })}`}</li>)}
            </ul>
          </section>
        ))}
        <section className={s.part}>
          <h2>{t("credits.code")}</h2>
          <p>{t("credits.codeAbout")}</p>
          <ul className={s.list}>
            {packages.map((p) => <li key={p.name}><a href={p.url}>{p.name}</a>{`, ${p.licence}`}</li>)}
          </ul>
        </section>
      </main>
    </Page>
  );
}
