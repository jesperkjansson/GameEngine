import { newId, parseCampaign, type Campaign, type Parsed } from "@gme/core";
import { t } from "./i18n";
import { load, save } from "./storage";

export function slug(name: string) {
  const plain = name.normalize("NFD").replace(/\p{M}|['’]/gu, "").toLowerCase();
  return plain.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60) || "campaign";
}

export const toFile = (c: Campaign) => ({
  name: `${slug(c.name)}.campaign.json`,
  blob: new Blob([JSON.stringify(c, null, 2)], { type: "application/json" }),
});

/** Not a part of every page: few ever need it. */
export const fetchWriter = () => import("@gme/core/markdown");
export const toMarkdownFile = async (c: Campaign, whom: "me" | "players") => ({
  name: `${slug(c.name)}${whom === "players" ? "-players" : ""}.md`,
  blob: new Blob([(await fetchWriter()).toMarkdown(c, whom)], { type: "text/markdown" }),
});

export async function fromFile(f: File): Promise<Parsed> {
  try {
    return parseCampaign(JSON.parse(await f.text()));
  } catch {
    return { ok: false, reason: "broken" };
  }
}

/** Puts a file's campaign among the others, beside the one it came from if that's still here. */
export async function addFromFile(f: File): Promise<Parsed | { ok: false; reason: "cannot-store" }> {
  const read = await fromFile(f);
  if (!read.ok) return read;
  try {
    const campaign = (await load(read.campaign.id)) ? asCopy(read.campaign) : read.campaign;
    return (await save(campaign, null)) === "saved" ? { ok: true, campaign } : { ok: false, reason: "cannot-store" };
  } catch {
    return { ok: false, reason: "cannot-store" };
  }
}

export const asCopy = (c: Campaign): Campaign => ({ ...c, id: newId(), name: t("campaign.copy", { name: c.name }) });

export function download({ name, blob }: { name: string; blob: Blob }) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
