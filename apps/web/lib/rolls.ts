import { create } from "zustand";
import { withSign, type Roll, type Thrown } from "@gme/rules";
import { tr } from "./rulesWords";

export type Done = Extract<Thrown, { ok: true }>;
/** `said`: the roll in words, as it's read aloud and as it stands in the list. */
export type Rolled = { id: string; campaign: string; who: string; said: string };
const KEPT = 20;

/** The latest rolls, until the page is closed. Not a part of the campaign: what comes of a roll is for the game master to write down. */
export const useRolls = create<{ rolls: Rolled[]; add: (rolled: Omit<Rolled, "id">) => void }>()((set) => ({
  rolls: [],
  add: (rolled) => set(({ rolls }) => ({ rolls: [{ ...rolled, id: crypto.randomUUID() }, ...rolls].slice(0, KEPT) })),
}));

const FACES = { 1: "roll.plus", 0: "roll.blank", "-1": "roll.minus" } as const;
export function inWords(roll: Roll, done: Done, wth: { name: string; value: number | null } | null): string {
  const face = (sides: number | "fate", n: number) => (sides === "fate" ? tr(FACES[String(n) as "0"]) : String(n));
  const count = (n: number) => (roll.words ? withSign(n) : String(n));
  const pools = done.pools.filter((p) => p.dice.length).map((p) => {
    const dice = p.dice.map((d) => (d.kept ? face(p.sides, d.value) : tr("roll.notCounted", { n: face(p.sides, d.value) }))).join(", ");
    const what = p.name || (p.sides === "fate" ? tr("roll.fate") : `${p.dice.length > 1 ? p.dice.length : ""}d${p.sides}`);
    return `${what}: ${dice}`;
  });
  return [
    wth && `${wth.name}${wth.value === null ? "" : ` ${roll.total === undefined ? wth.value : withSign(wth.value)}`}`,
    ...pools,
    done.total !== null && `${count(done.total)}${done.word ? `, ${done.word}` : ""}`,
    done.result && [done.result.name, done.result.text].filter(Boolean).join(": ").replace(/\.$/, ""),
    ...done.notes.map((n) => [n.name, n.text].filter(Boolean).join(": ").replace(/\.$/, "")),
  ].filter(Boolean).map((s) => `${s}.`).join(" ");
}
