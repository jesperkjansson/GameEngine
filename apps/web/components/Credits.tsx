"use client";
import { ArrowLeft } from "lucide-react";
import type { Credit } from "@gme/styles";
import { paper } from "@gme/styles/paper";
import { t } from "@/lib/i18n";
import type { Package } from "@/lib/packages";
import { Page } from "./Page";
import { TextLink } from "./TextLink";
import s from "./Credits.module.css";

/** What comes with the engine and is made by others. Gathered while the page is built, so none of it has to be loaded. */
export type Part = { id: string; title: string; about?: string; credits: (Credit & { /** The words its author asks for. */ notice?: string; changes?: string })[] };

export function Credits({ parts, packages }: { parts: Part[]; packages: Package[] }) {
  return (
    <Page style={paper}>
      <main className={s.main}>
        <TextLink href="/"><ArrowLeft aria-hidden />{t("campaigns.all")}</TextLink>
        <h1 className={s.title}>{t("credits.title")}</h1>
        <p>{t("credits.own")}</p>
        {parts.map((part) => (
          <section key={part.id} className={s.part} aria-labelledby={`part-${part.id}`}>
            <h2 id={`part-${part.id}`}>{part.title}</h2>
            {part.about && <p>{part.about}</p>}
            <ul className={s.list}>
              {part.credits.map((c) => (
                <li key={c.what}>
                  <a href={c.source}>{c.what}</a>{` ${t("credits.by", { author: c.author, licence: c.licence })}`}
                  {c.notice && <p>{`${c.notice} ${c.changes ?? ""}`}</p>}
                </li>
              ))}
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
