"use client";
import { t } from "@/lib/i18n";
import s from "./error.module.css";

/** Plain, with nothing from the library: it's loaded with every page, and whatever failed shouldn't fail here too. */
export default function Failed() {
  return (
    <main className={s.main}>
      <h1>{t("error.title")}</h1>
      <p role="alert">{t("error.text")}</p>
      <button type="button" onClick={() => location.reload()}>{t("error.again")}</button>
      {/* A whole new page, not a step within one that has failed. */}
      <a href="/">{t("campaigns.all")}</a>
    </main>
  );
}
