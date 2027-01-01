import type { Metadata } from "next";
import { CREDITS as RULES } from "@gme/rules/credits";
import { CREDITS } from "@gme/starts/credits";
import { STYLES } from "@gme/styles";
import { Credits, type Part } from "@/components/Credits";
import { t } from "@/lib/i18n";
import { packages } from "@/lib/packages";

export const metadata: Metadata = { title: t("credits.title") };

export default async function Page() {
  const parts: Part[] = [
    { id: "ideas", title: t("credits.ideas"), about: t("credits.ideasAbout"), credits: CREDITS },
    { id: "rules", title: t("credits.rules"), about: t("credits.rulesAbout"), credits: RULES },
    ...STYLES.map((s) => ({ id: s.id, title: t("credits.style", { name: s.name }), credits: s.credits })),
  ];
  return <Credits parts={parts} packages={await packages()} />;
}
