import { own, type Campaign, type Chapter, type Id } from "@gme/core";
import { t } from "./i18n";

export const sceneName = (c: Campaign, id: Id) => own(c.scenes, id)?.title || t("scene.untitled");
export const chapterName = (chapters: Chapter[], index: number) => chapters[index]?.title || t("outline.chapter", { n: index + 1 });
