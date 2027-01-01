import type { Campaign, Chapter, Id } from "@gme/core";
import { t } from "./i18n";

export const sceneName = (c: Campaign, id: Id) => c.scenes[id]?.title || t("scene.untitled");
export const chapterName = (chapters: Chapter[], index: number) => chapters[index]?.title || t("outline.chapter", { n: index + 1 });
