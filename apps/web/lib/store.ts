import { create } from "zustand";
import { record, redo, startHistory, undo, type Campaign, type History, type Id } from "@gme/core";
import { asCopy } from "./files";
import { forgetUnsaved, keepUnsaved, load, save, unsavedOf } from "./storage";

export type Status = "loading" | "not-found" | "saved" | "saving" | "newer-elsewhere" | "cannot-store";

type State = {
  campaign: Campaign | null;
  history: History | null;
  status: Status;
  open: (id: Id) => Promise<void>;
  /** `merge` names the place that is written in, so quick typing there is one step to undo. */
  change: (fn: (c: Campaign) => Campaign, merge?: string) => void;
  undo: () => void;
  redo: () => void;
  /** Stores what isn't stored yet, now. */
  flush: () => Promise<void>;
  /** The page may be gone in a moment: keeps what isn't stored where it can be kept at once, and stores it too if there's time. */
  leave: () => void;
  /** Takes the other tab's campaign and lets go of this one. */
  loadNewer: () => Promise<void>;
  /** Takes in what another tab has stored, if nothing here would be lost. */
  refresh: () => Promise<void>;
  /** Stores this tab's campaign beside the other tab's, and says which one it became. */
  keepAsCopy: () => Promise<Id | null>;
};

const SAVE_AFTER_MS = 300;

export const createCampaignStore = () =>
  create<State>()((set, get) => {
    /** When the stored campaign was last changed, as far as this tab knows. */
    let known: number | null = null;
    /** The same, for what is being stored right now. */
    let sending: number | null = null;
    /** Whether `leave` has kept something that isn't stored yet. */
    let kept = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let writing: Promise<void> = Promise.resolve();

    async function write() {
      const { campaign, status } = get();
      if (!campaign || (status !== "saving" && status !== "cannot-store")) return;
      sending = campaign.updatedAt;
      const result = await save(campaign, known);
      if (result === "saved" && kept) {
        kept = false;
        forgetUnsaved(campaign.id);
      }
      if (get().campaign?.id !== campaign.id) return;
      if (result === "saved") known = campaign.updatedAt;
      // More may have been written meanwhile; then its own timer is running.
      set({ status: result === "saved" && get().campaign !== campaign ? "saving" : result });
    }
    function flush() {
      clearTimeout(timer);
      timer = undefined;
      writing = writing.then(write);
      return writing;
    }
    function move(next: History) {
      const { history, status } = get();
      if (!history || next === history) return;
      // Undo brings back an old campaign, but as a new change, later than the last.
      const updatedAt = Math.max(Date.now(), history.now.updatedAt + 1);
      const now = { ...next.now, updatedAt };
      set({ history: { ...next, now }, campaign: now, status: status === "saved" ? "saving" : status });
      // Not put off by more writing: at most this long is ever unsaved.
      timer ??= setTimeout(() => void flush(), SAVE_AFTER_MS);
    }

    async function read(id: Id) {
      let campaign: Campaign | null = null;
      let status: Status = "not-found";
      try {
        campaign = await load(id);
      } catch {
        status = "cannot-store";
      }
      if (campaign) status = "saved";
      known = campaign?.updatedAt ?? null;
      const last = unsavedOf(id);
      kept = !!last && last.campaign.updatedAt !== campaign?.updatedAt;
      if (last && kept) {
        // Changed on top of what is stored, or beside it?
        if (campaign && !last.known.includes(campaign.updatedAt)) {
          known = last.known[0] ?? null;
          status = "newer-elsewhere";
        } else if (status !== "cannot-store") status = "saving";
        campaign = last.campaign;
      } else if (last) forgetUnsaved(id);
      set({ campaign, history: campaign && startHistory(campaign), status });
      if (status === "saving") await flush();
    }

    return {
      campaign: null,
      history: null,
      status: "loading",
      async open(id) {
        await flush();
        const now = get();
        // Couldn't be stored: then this is the only one there is.
        if (now.campaign?.id === id && now.status !== "saved") return;
        await read(id);
      },
      change(fn, merge) {
        const { history } = get();
        if (history) move(record(history, fn(history.now), merge));
      },
      undo: () => void (get().history && move(undo(get().history!))),
      redo: () => void (get().history && move(redo(get().history!))),
      flush,
      leave() {
        const { campaign, status } = get();
        if (!campaign || status === "saved") return;
        kept = true;
        keepUnsaved({ known: [known, sending], campaign });
        void flush();
      },
      async loadNewer() {
        const { campaign } = get();
        if (!campaign) return;
        forgetUnsaved(campaign.id);
        await read(campaign.id);
      },
      async refresh() {
        const { campaign, status } = get();
        if (!campaign || status !== "saved") return;
        const there = await load(campaign.id).catch(() => null);
        if (there && there.updatedAt !== known && get().campaign === campaign) await get().open(campaign.id);
      },
      async keepAsCopy() {
        const { campaign } = get();
        if (!campaign) return null;
        const copy = asCopy(campaign);
        if ((await save(copy, null)) !== "saved") return null;
        // From here on this tab has the copy, and nothing of its own in the other.
        forgetUnsaved(campaign.id);
        known = copy.updatedAt;
        kept = false;
        set({ campaign: copy, history: startHistory(copy), status: "saved" });
        return copy.id;
      },
    };
  });

export const useCampaign = createCampaignStore();
