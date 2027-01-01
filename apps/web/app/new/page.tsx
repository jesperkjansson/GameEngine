import { Suspense } from "react";
import type { Metadata } from "next";
import { Start } from "@/components/start/Start";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("campaigns.new") };

export default function New() {
  return (
    <Suspense>
      <Start />
    </Suspense>
  );
}
