import type { Campaign, Id } from "@gme/core";
import { t } from "./i18n";

export const sceneName = (c: Campaign, id: Id) => c.scenes[id]?.title || t("scene.untitled");
export const chapterName = (c: Campaign, index: number) => c.chapters[index]?.title || t("outline.chapter", { n: index + 1 });
