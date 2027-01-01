import type { Campaign, Id, Kind } from "./campaign";
import { namesIn } from "./names";
import { mentionsIn, plain } from "./text";

/** Something that would make the story better. Found by plain rules, and always true when it is said. */
export type Step =
  | { id: string; type: "name"; name: string; times: number }
  | { id: string; type: "wants"; entity: Id; scenes: number }
  | { id: string; type: "unfound"; entity: Id }
  | { id: string; type: "unreached"; scene: Id }
  | { id: string; type: "nobody" }
  | { id: string; type: "nowhere" };

const MOST = 3;

/** What to do next: at most three things, the most useful first, and never two alike. */
export function nextSteps(c: Campaign): Step[] {
  const quiet = new Set(c.quiet);
  if (quiet.has("*")) return [];
  const scenes = c.chapters.flatMap((chapter) => chapter.sceneIds).map((id) => c.scenes[id]!);
  const entities = Object.values(c.entities);
  const has = (kind: Kind) => entities.some((e) => e.kind === kind);

  const named = new Map<Id, number>();
  for (const scene of scenes) for (const id of mentionsIn(scene.body)) named.set(id, (named.get(id) ?? 0) + 1);
  const reached = new Set(c.links.map((l) => l.to));
  const begun = scenes.filter((s) => plain(s.body)).length >= 2;

  const ways: (() => Step | undefined)[] = [
    () => namesIn(c).map(({ name, times }): Step => ({ id: `name:${name.toLocaleLowerCase("en")}`, type: "name", name, times })).find((s) => !quiet.has(s.id)),
    () =>
      entities
        .filter((e) => e.kind === "person" && (named.get(e.id) ?? 0) >= 2 && !e.note && !e.asks && !plain(e.body))
        .map((e): Step => ({ id: `wants:${e.id}`, type: "wants", entity: e.id, scenes: named.get(e.id)! }))
        .find((s) => !quiet.has(s.id)),
    () => entities.filter((e) => e.kind === "clue" && !named.has(e.id)).map((e): Step => ({ id: `unfound:${e.id}`, type: "unfound", entity: e.id })).find((s) => !quiet.has(s.id)),
    () => (c.links.length ? scenes.slice(1) : []).filter((s) => !reached.has(s.id)).map((s): Step => ({ id: `unreached:${s.id}`, type: "unreached", scene: s.id })).find((s) => !quiet.has(s.id)),
    () => (begun && !asksWho() && !has("person") && !quiet.has("nobody") ? { id: "nobody", type: "nobody" } : undefined),
    () => (begun && !asksWho() && !has("place") && !quiet.has("nowhere") ? { id: "nowhere", type: "nowhere" } : undefined),
  ];
  const steps: Step[] = [];
  // The name asked about may be the one that's missing.
  const asksWho = () => steps[0]?.type === "name";
  for (const way of ways) {
    const step = way();
    if (step) steps.push(step);
    if (steps.length === MOST) break;
  }
  return steps;
}
