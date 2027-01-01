import type { SuggestionProps } from "@tiptap/suggestion";
import { KINDS, addEntity, type Campaign, type Id, type Kind } from "@gme/core";
import { createStore } from "zustand/vanilla";
import { t } from "./i18n";
import { useCampaign } from "./store";

/** Someone new in the story is most often the game master's own, so a hero is offered last. */
const NEW = [...KINDS.filter((kind) => kind !== "hero"), "hero"] as const;

/** One thing that can be picked after typing @: someone there is, or a new one. */
export type Choice = { key: string; label: string; note: string; name: string } & ({ id: Id } | { create: Kind });
export type Picked = { id: Id; label: string };

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const MOST_WORDS = 4;

export function choices(c: Campaign, query: string): Choice[] {
  const name = query.trim();
  // Past a few words it's a sentence again, not a name.
  if (name.split(/\s+/).length > MOST_WORDS || /\s\s$/.test(query)) return [];
  const sought = fold(name);
  const known = Object.values(c.entities)
    .filter((e) => fold(e.name).includes(sought))
    .toSorted((a, b) => Number(fold(b.name).startsWith(sought)) - Number(fold(a.name).startsWith(sought)) || a.name.localeCompare(b.name));
  const found = known.slice(0, 6).map((e): Choice => ({ key: e.id, id: e.id, name: e.name, label: e.name, note: t(`kind.${e.kind}`) }));
  // "@Ingrid waits" has found Ingrid, and gone on. "@Ingrid Berg" and "@Guard 2" may be someone new.
  const goneOn = Object.values(c.entities).some((e) => e.name && sought.startsWith(`${fold(e.name)} `) && /^\p{Ll}/u.test(name.split(/\s+/)[e.name.trim().split(/\s+/).length] ?? ""));
  if (!name || goneOn || known.some((e) => fold(e.name) === sought)) return found;
  return [...found, ...NEW.map((kind): Choice => ({ key: kind, create: kind, name, label: t(`new.${kind}`, { name }), note: "" }))];
}

type State = { items: Choice[]; at: number; rect: DOMRect | null; pick: ((c: Choice) => void) | null };
const CLOSED: State = { items: [], at: 0, rect: null, pick: null };

/** The list under the cursor, between the editor that fills it and the page that shows it. */
export function createSuggest(merge: string) {
  const store = createStore<State>(() => CLOSED);
  const close = () => store.setState(CLOSED);
  const show = (props: SuggestionProps<Choice, Picked>) =>
    store.setState({
      items: props.items,
      at: 0,
      rect: props.clientRect?.() ?? null,
      pick: (choice) => {
        let id = "id" in choice ? choice.id : "";
        if ("create" in choice) {
          // In the same step to undo as the text it's named in.
          useCampaign.getState().change((c) => {
            const added = addEntity(c, choice.create, choice.name);
            id = added.id;
            return added.campaign;
          }, merge);
        }
        props.command({ id, label: choice.name });
      },
    });
  return {
    store,
    close,
    options: {
      char: "@",
      allowSpaces: true,
      items: ({ query }: { query: string }) => choices(useCampaign.getState().campaign!, query),
      render: () => ({
        onStart: show,
        onUpdate: show,
        onExit: close,
        onKeyDown({ event }: { event: KeyboardEvent }) {
          const { items, at, pick } = store.getState();
          if (!items.length) return false;
          if (event.key === "ArrowDown") store.setState({ at: (at + 1) % items.length });
          else if (event.key === "ArrowUp") store.setState({ at: (at + items.length - 1) % items.length });
          else if (event.key === "Enter" || event.key === "Tab") pick?.(items[at]!);
          else if (event.key === "Escape") close();
          else return false;
          return true;
        },
      }),
    },
  };
}
export type Suggest = ReturnType<typeof createSuggest>;
