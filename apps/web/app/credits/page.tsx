import type { Metadata } from "next";
import { Credits } from "@/components/Credits";
import { t } from "@/lib/i18n";
import { packages } from "@/lib/packages";

export const metadata: Metadata = { title: t("credits.title") };

export default async function Page() {
  return <Credits packages={await packages()} />;
}
