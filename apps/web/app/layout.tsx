import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@gme/styles/fonts.css";
import "@gme/styles/materials.css";
import { t } from "@/lib/i18n";
import "./base.css";

export const metadata: Metadata = { title: t("app.name"), description: t("app.about") };
export const viewport: Viewport = { width: "device-width", initialScale: 1, interactiveWidget: "resizes-content" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
