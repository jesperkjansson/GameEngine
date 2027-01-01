import type { Campaign } from "@gme/core";
import { SETS, checkRules, loadSet, readRules, type Rules, type RulesCredit, type SetId } from "@gme/rules";
import { newId } from "@gme/rules/edit";
import { slug } from "./files";
import { faultWords } from "./formula";
import { tr } from "./rulesWords";

/** Rules as files, to keep or to give to someone. */

/** Ours are a few tens of KB. Nobody writes this much by hand. */
const LARGEST = 1_000_000;
const OURS: string[] = SETS.map((s) => s.id);
/** Nothing was taken from it that needs a name. */
const EMPTY = "The empty sheet";
export const LICENCES = ["CC BY 4.0", "CC BY-SA 4.0", "CC0 1.0"] as const;

export type OpenedRules = { ok: true; rules: Rules; /** What doesn't add up in it, in words. */ faults: string[] } | { ok: false; reason: "broken" | "not-rules" | "newer" | "no-licence" | "too-large" };
/** Each thing someone did, said one time. */
const once = (all: RulesCredit[]) => [...new Map(all.map((c) => [JSON.stringify(c), c])).values()];
const same = (a: Rules, b: Rules) => JSON.stringify({ ...a, id: "" }) === JSON.stringify({ ...b, id: "" });

/** What's in the file, with an id that is free in this campaign: what is there already is never written over. */
export async function fromRulesFile(file: File, campaign: Campaign): Promise<OpenedRules> {
  if (file.size > LARGEST) return { ok: false, reason: "too-large" };
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return { ok: false, reason: "broken" };
  }
  const read = readRules(data);
  if (!read.ok) {
    const { licence, credits } = (data ?? {}) as { licence?: unknown; credits?: unknown };
    const unsigned = typeof licence !== "string" || !licence.trim() || !Array.isArray(credits) || !credits.length;
    return { ok: false, reason: read.reason === "broken" && unsigned ? "no-licence" : read.reason };
  }
  // From here on it's someone else's: whoever changes it now is named after them, never instead.
  const from = { ...read.rules, credits: once(read.rules.credits.map((c) => ({ ...c, what: c.what === tr("rulesFile.own") ? read.rules.name : c.what === tr("rulesFile.changes") ? tr("rulesFile.changesTo", { name: read.rules.name }) : c.what }))) };
  const has = Object.values(campaign.rules ?? {}), known = has.find((r) => !OURS.includes(r.id) && same(r, from));
  const rules = known ?? { ...from, id: newId(read.rules.name, [...OURS, ...has.map((r) => r.id)]) };
  const faults = checkRules(rules).map((f) => `${"part" in f && f.part ? `${f.part}: ` : ""}${faultWords(f, rules.sheets.find((s) => s.name === f.sheet) ?? null)}`);
  return { ok: true, rules, faults };
}

/** One of those that come with the engine, as it came. */
export const isOurs = async (rules: Rules): Promise<boolean> => OURS.includes(rules.id) && same(rules, await loadSet(rules.id as SetId));

export type Signature = { name: string; author: string; licence: string; source: string };
const OWN = () => [tr("rulesFile.own"), tr("rulesFile.changes")];
/** What was said about the game master's own part, the last time it was saved. */
export const mine = (rules: Rules): RulesCredit | undefined => {
  const credit = rules.credits.find((c) => OWN().includes(c.what));
  return credit && { ...credit, source: credit.source === tr("rulesFile.nowhere") ? "" : credit.source };
};
/** The rules with the game master's name on what is theirs, after everyone whose work it's made from. */
export function ready(rules: Rules, { name, author, licence, source }: Signature): Rules {
  const others = rules.credits.filter((c) => !OWN().includes(c.what) && c.what !== EMPTY);
  const credits = once([...others, { what: tr(others.length ? "rulesFile.changes" : "rulesFile.own"), author: author.trim(), source: source.trim() || tr("rulesFile.nowhere"), licence }]);
  return { ...rules, name: name.trim(), licence: [...new Set(credits.map((c) => c.licence))].join(", "), credits };
}
/** Whether it can be opened again. So many names may be on it that there is no room for another. */
export const canBeKept = (rules: Rules) => readRules(rules).ok;
export const rulesFile = (rules: Rules) => ({ name: `${slug(rules.name)}.rules.json`, blob: new Blob([JSON.stringify(rules, null, 2)], { type: "application/json" }) });
