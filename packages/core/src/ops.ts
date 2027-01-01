import { emptyDoc, emptyScene, newId, type Campaign, type Chapter, type Doc, type Entity, type Id, type Kind, type Scene } from "./campaign";
import { withSheet } from "./rules";
import { mentionsIn, unmention } from "./text";

/**
 * Every change to a campaign: a campaign in, a new one out, the old one
 * untouched. A change that can't be made gives the same campaign back.
 */

type Added = { campaign: Campaign; id: Id };
const without = <T>(all: Record<Id, T>, id: Id) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id));
const inChapters = (c: Campaign, change: (chapter: Chapter) => Chapter): Chapter[] => c.chapters.map(change);

// ── Chapters ────────────────────────────────────────────────────────────────

export function addChapter(c: Campaign, title: string): Campaign {
  return { ...c, chapters: [...c.chapters, { id: newId(), title, sceneIds: [] }] };
}

export function renameChapter(c: Campaign, id: Id, title: string): Campaign {
  return { ...c, chapters: inChapters(c, (chapter) => (chapter.id === id ? { ...chapter, title } : chapter)) };
}

/** Its scenes go to the chapter before it (or after, for the first). The last chapter stays. */
export function removeChapter(c: Campaign, id: Id): Campaign {
  const at = c.chapters.findIndex((chapter) => chapter.id === id);
  if (at < 0 || c.chapters.length === 1) return c;
  const scenes = c.chapters[at]!.sceneIds;
  const chapters = c.chapters.filter((chapter) => chapter.id !== id);
  const heir = chapters[Math.max(0, at - 1)]!;
  return {
    ...c,
    chapters: chapters.map((chapter) =>
      chapter !== heir ? chapter : { ...chapter, sceneIds: at === 0 ? [...scenes, ...chapter.sceneIds] : [...chapter.sceneIds, ...scenes] },
    ),
  };
}

// ── Scenes ──────────────────────────────────────────────────────────────────

/** How far apart scenes are put on the board when nobody has said where. */
export const SPACE = { x: 400, y: 200 };

/** The nearest empty place to the right of the last scene, a row down when it gets far. */
function emptySpot(c: Campaign): Scene["at"] {
  const all = Object.values(c.scenes);
  const last = all.at(-1);
  if (!last) return { x: 0, y: 0 };
  const taken = (x: number, y: number) => all.some((s) => Math.abs(s.at.x - x) < SPACE.x * 0.9 && Math.abs(s.at.y - y) < SPACE.y * 0.9);
  const left = Math.min(...all.map((s) => s.at.x));
  let { x, y } = last.at;
  do {
    x += SPACE.x;
    if (x >= left + SPACE.x * 4) {
      x = left;
      y += SPACE.y;
    }
  } while (taken(x, y));
  return { x, y };
}

export function addScene(c: Campaign, chapterId: Id, init: Partial<Pick<Scene, "title" | "at">> = {}): Added {
  const scene: Scene = { ...emptyScene(newId()), at: emptySpot(c), ...init };
  const chapter = c.chapters.find((x) => x.id === chapterId) ?? c.chapters.at(-1)!;
  return {
    id: scene.id,
    campaign: {
      ...c,
      scenes: { ...c.scenes, [scene.id]: scene },
      chapters: inChapters(c, (x) => (x === chapter ? { ...x, sceneIds: [...x.sceneIds, scene.id] } : x)),
    },
  };
}

export function editScene(c: Campaign, id: Id, patch: Partial<Omit<Scene, "id">>): Campaign {
  const scene = c.scenes[id];
  return scene ? { ...c, scenes: { ...c.scenes, [id]: { ...scene, ...patch } } } : c;
}

export function removeScene(c: Campaign, id: Id): Campaign {
  if (!c.scenes[id]) return c;
  return {
    ...c,
    scenes: without(c.scenes, id),
    chapters: inChapters(c, (chapter) => ({ ...chapter, sceneIds: chapter.sceneIds.filter((s) => s !== id) })),
    links: c.links.filter((l) => l.from !== id && l.to !== id),
  };
}

/** `index` is the scene's place in the chapter once it has been moved. */
export function moveScene(c: Campaign, id: Id, chapterId: Id, index: number): Campaign {
  if (!c.scenes[id] || !c.chapters.some((chapter) => chapter.id === chapterId)) return c;
  return {
    ...c,
    chapters: inChapters(c, (chapter) => {
      const sceneIds = chapter.sceneIds.filter((s) => s !== id);
      return { ...chapter, sceneIds: chapter.id === chapterId ? sceneIds.toSpliced(index, 0, id) : sceneIds };
    }),
  };
}

// ── Arrows between scenes ───────────────────────────────────────────────────

export function addLink(c: Campaign, from: Id, to: Id, when = ""): Campaign {
  if (from === to || !c.scenes[from] || !c.scenes[to] || c.links.some((l) => l.from === from && l.to === to)) return c;
  return { ...c, links: [...c.links, { id: newId(), from, to, when }] };
}

export function editLink(c: Campaign, id: Id, when: string): Campaign {
  return { ...c, links: c.links.map((l) => (l.id === id ? { ...l, when } : l)) };
}

export function removeLink(c: Campaign, id: Id): Campaign {
  return { ...c, links: c.links.filter((l) => l.id !== id) };
}

// ── People, places and the rest ─────────────────────────────────────────────

export function addEntity(c: Campaign, kind: Kind, name: string): Added {
  const entity: Entity = { id: newId(), kind, name, note: "", body: emptyDoc() };
  return { id: entity.id, campaign: { ...c, entities: { ...c.entities, [entity.id]: withSheet(c, entity) } } };
}

export function editEntity(c: Campaign, id: Id, patch: Partial<Omit<Entity, "id">>): Campaign {
  const entity = c.entities[id];
  return entity ? { ...c, entities: { ...c.entities, [id]: { ...entity, ...patch } } } : c;
}

/** Where they were named, the name stays as plain text. */
export function removeEntity(c: Campaign, id: Id): Campaign {
  const gone = c.entities[id];
  if (!gone) return c;
  const mend = <T extends { body: Doc }>(all: Record<Id, T>) =>
    Object.fromEntries(Object.entries(all).map(([key, x]) => [key, mentionsIn(x.body).includes(id) ? { ...x, body: unmention(x.body, id, gone.name) } : x]));
  return { ...c, scenes: mend(c.scenes), entities: mend(without(c.entities, id)) };
}

// ── Loose ideas ─────────────────────────────────────────────────────────────

export function addIdea(c: Campaign, text: string): Campaign {
  return { ...c, ideas: [...c.ideas, { id: newId(), text }] };
}

export function editIdea(c: Campaign, id: Id, text: string): Campaign {
  return { ...c, ideas: c.ideas.map((idea) => (idea.id === id ? { ...idea, text } : idea)) };
}

export function removeIdea(c: Campaign, id: Id): Campaign {
  return { ...c, ideas: c.ideas.filter((idea) => idea.id !== id) };
}

export function ideaToScene(c: Campaign, id: Id, chapterId: Id): Campaign {
  const idea = c.ideas.find((x) => x.id === id);
  return idea ? removeIdea(addScene(c, chapterId, { title: idea.text }).campaign, id) : c;
}

// ── Prompts and suggestions ─────────────────────────────────────────────────

/** Takes away a prompt, or all of them without `index`. */
export function dropAsk(c: Campaign, at: { scene: Id } | { entity: Id }, index?: number): Campaign {
  const drop = <T extends { asks?: string[] | undefined }>({ asks, ...rest }: T) => {
    const left = index === undefined ? [] : (asks ?? []).toSpliced(index, 1);
    return { ...rest, ...(left.length && { asks: left }) };
  };
  if ("scene" in at) {
    const scene = c.scenes[at.scene];
    return scene?.asks ? { ...c, scenes: { ...c.scenes, [at.scene]: drop(scene) as Scene } } : c;
  }
  const entity = c.entities[at.entity];
  return entity?.asks ? { ...c, entities: { ...c.entities, [at.entity]: drop(entity) as Entity } } : c;
}

/** Never suggests this again; "*" for nothing at all. */
export function hush(c: Campaign, step: string): Campaign {
  return c.quiet?.includes(step) ? c : { ...c, quiet: [...(c.quiet ?? []), step] };
}
