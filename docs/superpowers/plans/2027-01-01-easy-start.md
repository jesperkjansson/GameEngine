# Easy Start Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Someone who has never run a game answers a few questions, with dice for ideas, and steps into a linked story they can play; afterwards the engine keeps pointing out the next useful thing.

**Architecture:** A new package `starts` holds methods and idea tables as data, and pure functions that roll ideas, sketch the map and build a campaign. `core` gets prompts, name linking and the rules behind "What's next". The app gets one new page, `/new`, which plays any method.

**Tech Stack:** as the rest of the engine (TypeScript, React 19, Next.js 16, `zod/mini`, Zustand, Vitest, Playwright). No new libraries; seven new looks add `@fontsource` fonts.

**Spec:** `docs/superpowers/specs/2027-01-01-easy-start-design.md` (approved by the user)

## Global Constraints

- **No AI**, and no network calls. Everything works offline once the page is open.
- Answers are used exactly as written. Only names are ever put into the engine's own sentences.
- Methods and tables are files. Adding one needs no code.
- Every table carries source, licence and credit; one without is refused.
- Nothing from Miracles & magicians. No brand names of story methods. No D&D creature names.
- No points, medals, levels, streaks, ornaments or sound.
- "Start empty" is never more than one press away.
- Prompts never reach the players' version or the text files.
- Existing campaigns open as before; the file format stays version 1, with new fields that may be missing.
- Keyboard, screen reader, 320 px, every look, and reduced motion (a plain change instead of movement).
- Text contrast at least 4.5:1, frames 3:1, in every look.
- Script limits, compressed: `/` 200 KB and `/credits` 200 KB and scene 470 KB, all unchanged. `/new` at most 240 KB before a kind is chosen.
- Every visible word of the app goes through `t()`; words that belong to a method are in its file.

## Review Focus

1. **An answer that isn't what was expected** (a whole story pasted in, only spaces, only a comma, emoji, `<b>`, `{place}`): kept exactly, never breaks the map, the title or the file. (Task 4)
2. **Back, reload or a closed tab in the middle:** the answers are there, Back goes one question back, and one finished start never makes two campaigns. (Task 6, Task 8)
3. **Rolling over something you wrote:** your words can be brought back with one press. (Task 7)
4. **"What's next" in a large or finished campaign:** never slows typing, never nags about what was dismissed, and its suggestions are true. (Task 3, Task 9)
5. **The browser can't store** at the last step: it says so, and the answers stay. (Task 8)

## Files

```
packages/styles/src/{map,star,case,vigil,plan,terminal,picture}/style.json   new looks
packages/core/src/campaign.ts      + Scene.asks, Entity.asks, Campaign.quiet
packages/core/src/names.ts         names found in text, and linking them
packages/core/src/next.ts          What's next
packages/starts/src/method.ts      what a method file may hold; parseMethod
packages/starts/src/story.ts       answers -> sketch, answers -> campaign
packages/starts/src/table.ts       what a table file may hold; roll
packages/starts/src/methods/*.json evening, villain, mystery, acts
packages/starts/src/tables/*.json  fantasy, space, mystery, horror
apps/web/app/new/page.tsx          the page
apps/web/components/start/         Start, Choose, Question, StoryMap, Finish (+ css)
apps/web/components/{Asks,Next}.tsx
apps/web/lib/draft.ts              what has been answered so far, kept in the browser
docs/making-a-method.md
```

---

### Task 1: Seven looks

**Files:** Create the seven `style.json`; modify `packages/styles/{package.json,fonts.css,src/index.ts,src/styles.test.ts}`, `apps/web/components/{StylePicker,Credits}.tsx`, `apps/web/app/credits/page.tsx`, `apps/web/lib/messages/en.json`.

**Interfaces — Produces:** `STYLES` in the order paper, pixel, map, star, case, vigil, plan, terminal, picture. Import path `@gme/styles/paper` with only `paper`, so the list of campaigns doesn't load all nine.

| id, name | ground sheet ink soft line faint mark onMark secret | text / title, size | line | corner | grid | steps |
|---|---|---|---|---|---|---|
| map, Old map | ecdfc2 f6edd8 33241a 6a5240 5a3f2b c9b48c 7a2e1d fbf4e4 8a2b1c | IM Fell English, 18 | 1.5 / 6 | square | none | – |
| star, Star chart | 0b1226 121c38 e6edfb a3b3d4 7f9bd1 2b3a63 f2c14e 0b1226 ff9d8a | Chakra Petch, 15 | 1 / 0 | cut 10 | lines | – |
| case, Case file | d9c7a0 fbf7ec 26221c 5b5141 4a4234 bda97e 9c1c1c ffffff 9c1c1c | Courier Prime / Special Elite, 15 | 1 / 0 | square | none | – |
| vigil, Vigil | 120f12 1c171b ece3d6 b3a596 9a8776 3d3236 b8323a ffffff f08a80 | Cormorant Garamond / Pirata One, 19 | 1 / 0 | square | none | – |
| plan, Blueprint | 14437a 14437a f3f8ff c3d6ee dbe8f8 3a689f ffffff 14437a ffd68a | Share Tech Mono / Architects Daughter, 15 | 1.5 / 4 | square | lines | – |
| terminal, Terminal | 07120b 0b1a10 8df5a5 5fbf78 4fa868 1d4a2a 8df5a5 07120b ffcf6b | VT323, 20 | 2 / 0 | stepped 4 | none | 6 |
| picture, Picture book | fdf1e3 ffffff 3a2e4a 6d5f7e 8a73a8 e6d3ea 2f6f62 ffffff a8431f | Andika / Fredoka, 16 | 2 / 0 | round 18 | dots | – |

- [ ] **Step 1: Failing tests** in `styles.test.ts`: the order above; for every style, that `fonts.css` imports the file for each font it names, and that the font's package in `node_modules` has the licence its credit states and holds `å ä ö é ñ` in its latin file's unicode range. The existing tests ("is a whole style", "can be read") cover each new style by themselves.
- [ ] **Step 2:** `npx vitest run --project styles` → FAIL on the order.
- [ ] **Step 3:** Add packages, fonts (400, and 700 where there is one), files, credits (authors from each font's package), and a line about each in `en.json` (`style.map` …). Give the credits page its styles' names and credits from the server page, so it doesn't load the style reader.
- [ ] **Step 4:** Styles tests, `npm run typecheck`, and `size.spec.ts` → PASS with unchanged limits.
- [ ] **Step 5:** Run the component library's stories once in each new look with `VITE_GME_STYLE`, and look at a scene page and the board in all seven at 1280 and 390 px. Fix what is clipped or unreadable. Keep paper and pixel as the two that run every time.
- [ ] **Step 6:** Commit `Seven new looks`.

### Task 2: Prompts in core, and linking names

**Files:** Modify `packages/core/src/{campaign,ops,index}.ts`; create `names.ts`, `names.test.ts`; extend `campaign.test.ts`, `text.test.ts`.

**Interfaces — Produces:**
- `Scene.asks?: string[]`, `Entity.asks?: string[]`, `Campaign.quiet?: string[]` (ids of dismissed suggestions; `"*"` turns the box off).
- `dropAsk(c: Campaign, at: { scene: Id } | { entity: Id }, index?: number): Campaign`, without `index` all of them.
- `hush(c: Campaign, step: string): Campaign`
- `namesIn(c: Campaign): { name: string; times: number }[]`, most used first.
- `linkName(c: Campaign, kind: Kind, name: string): { campaign: Campaign; id: Id }`

- [ ] **Step 1: Failing tests**

```ts
it("reads a campaign from before there were prompts", () => expect(parseCampaign(old)).toMatchObject({ ok: true }));
it("never shows players a prompt or what was dismissed", () => {
  const seen = JSON.stringify(playerView(withAsks("Who lies here?", "want:x")));
  expect(seen).not.toContain("Who lies here?"); expect(seen).not.toContain("want:x");
});
it("finds a name written three times, not words that only start a sentence", () => {
  expect(namesIn(story("They sail to Saltholm. In Saltholm it rains.", "People leave Saltholm at night. People talk. People wait.")))
    .toEqual([{ name: "Saltholm", times: 3 }]);
});
it("keeps names of several words together", () => expect(names("met Olav Berg", "saw Olav Berg", "with Olav Berg")).toEqual(["Olav Berg"]));
it("leaves out days, months, I, and anyone who is already in the story", …);
it("links every place the name is written, inside secrets too, and only whole words", () => {
  const { campaign, id } = linkName(story("To Saltholm.", "Saltholmers of Saltholm."), "place", "Saltholm");
  expect(bodies(campaign).map((b) => mentionsIn(b))).toEqual([[id], [id]]);
  expect(plain(bodies(campaign)[1]!, campaign.entities)).toBe("Saltholmers of Saltholm.");
});
```

- [ ] **Step 2:** run core → FAIL. **Step 3:** implement. A name counts when it is written at least three times, at least twice of them not first in a sentence or line; letters by `\p{Lu}`/`\p{L}`. Prompts are at most 20 of 300 characters each in a file; longer ones are cut, not refused. **Step 4:** core → PASS. **Step 5:** commit `Prompts, and names found in the text`.

### Task 3: What's next

**Files:** Create `packages/core/src/next.ts`, `next.test.ts`.

**Interfaces — Produces:** `nextSteps(c: Campaign): Step[]`, at most three, never two of the same type, in this order:

```ts
type Step =
  | { id: string; type: "name"; name: string; times: number }   // `name:saltholm`
  | { id: string; type: "wants"; entity: Id; scenes: number }   // a person in two scenes or more, without note, text or prompts
  | { id: string; type: "unfound"; entity: Id }                 // a clue that no scene names, secrets counted as naming
  | { id: string; type: "unreached"; scene: Id }                // not the first scene, no arrow to it, and the story has arrows
  | { id: string; type: "nobody" }                              // two scenes or more with text, and no people
  | { id: string; type: "nowhere" };                            // the same, and no places
```

- [ ] **Step 1: Failing tests:** one for each type with the smallest campaign that gives it and one that just doesn't; `[]` for a new empty campaign; `[]` when `quiet` has `"*"`; a dismissed id never returns; the same campaign gives the same steps; 300 scenes of 2 000 characters take under 50 ms.
- [ ] **Steps 2–5:** FAIL, implement, PASS, commit `What's next`.

### Task 4: Methods, the map and the story from answers

**Files:** Create `packages/starts/{package.json,tsconfig.json,src/index.ts,src/method.ts,src/story.ts,src/story.test.ts,src/methods/mystery.json}`; add project `starts` to `vitest.config.ts` and `npm test`.

**Interfaces — Produces:**

```ts
type Method = {
  id: string; name: string; about: string; length: string;          // "For one to three sessions"
  questions: {
    id: string; ask: string;
    lead?: { text: string; without: string };                        // "Someone in {place} knows why." / "Someone knows why."
    examples: string[];                                              // 3 to 6, also the ideas when no kind is chosen
    ideas: Slot; many?: 2 | 3;                                       // several fields under one question
  }[];
  chapters: string[];
  things: {
    key: string; type: "scene" | Kind; from?: string;                // "what", or "clues.1" for the second field
    title: string;                                                   // the method's own title, for a skipped or long answer
    chapter?: number; col: number; row: number;                      // place on the map; people and places stand beside a scene
    holds?: string[]; secretly?: string[];                           // who and what is named in the scene, openly or in a secret
    secret?: string;                                                 // the question whose answer is kept as a secret here
    leads?: string[]; asks?: string[];
  }[];
};
type Slot = "place" | "trouble" | "person" | "group" | "goal" | "obstacle" | "setback" | "secret" | "clue" | "find" | "sign" | "ending" | "turn";
type Answers = Record<string, string[]>;
parseMethod(data: unknown): { ok: true; method: Method } | { ok: false; reason: string };
split(answer: string): { name: string; rest: string };               // at the first comma
lead(m: Method, q: number, a: Answers): string;
sketch(m: Method, a: Answers, now?: number): { things: { key: string; type: "scene" | Kind; label: string; col: number; row: number; state: "drawn" | "open" | "waiting"; question?: number }[]; paths: { from: string; to: string; drawn: boolean }[] };
build(m: Method, a: Answers, name: string, styleId: string): Campaign;
```

- [ ] **Step 1: Failing tests** (with `mystery.json`, written from the spec's table):

```ts
it("makes titles of short answers and text of long ones, word for word", () => {
  const c = build(mystery, { ...full, what: ["The light goes out"] }, "Skarv", "case");
  expect(titles(c)[0]).toBe("The light goes out");
  const long = "The light goes out, and the boats that were on their way home never come in to the harbour.";
  const d = build(mystery, { ...full, what: [long] }, "Skarv", "case");
  expect(titles(d)[0]).toBe("What people notice"); expect(text(d, 0)).toContain(long);
});
it("takes the name before the first comma", () => expect(split("Ingrid, who keeps the lighthouse")).toEqual({ name: "Ingrid", rest: "who keeps the lighthouse" }));
it("lets each clue be found in two scenes", …);
it("keeps what really happened from the players", () => expect(JSON.stringify(playerView(c))).not.toContain(full.truth[0]));
it("gives a whole story when everything is skipped", () => {
  const c = build(mystery, {}, "", "paper");
  expect(Object.keys(c.entities)).toEqual([]); expect(reachable(c)).toBe(true); expect(Object.values(c.scenes).every((s) => s.asks?.length)).toBe(true);
});
it.each(["   ", ",", ", who", "{place}", "<b>x</b>", "🦀", "a".repeat(20_000), "one\ntwo"])("takes %j as it is", (odd) => {
  const c = build(mystery, Object.fromEntries(mystery.questions.map((q) => [q.id, [odd, odd, odd]])), odd, "paper");
  expect(parseCampaign(JSON.parse(JSON.stringify(c)))).toEqual({ ok: true, campaign: c });
});
it("draws a thing once it's answered, opens the next, and leaves the rest out of sight", …);
it("refuses a method that leads to something it doesn't have", …);
```

- [ ] **Step 2:** FAIL. **Step 3:** implement. Short is at most 60 characters on one line. An answer of only spaces is skipped. `lead` puts in the name only when `split` gives one of 1–40 characters. People, places and clues that were skipped are not made, and their question becomes a prompt in the scene that would have held them. Scene places on the board are `col`,`row` times `SPACE`. **Step 4:** PASS. **Step 5:** commit `Stories from answers`.

### Task 5: The other three methods, and the idea tables

**Files:** Create `methods/{evening,villain,acts}.json`, `src/table.ts`, `src/table.test.ts`, `src/methods.test.ts`, `tables/{fantasy,space,mystery,horror}.json`; extend `index.ts`.

**Interfaces — Produces:**

```ts
type Table = { id: Kind; credits: (Credit & { notice?: string; changes?: string })[]; lists: Record<string, { credit: number; items: string[] }>; ideas: Record<Slot, string[]> };
const KINDS_OF_STORY = [{ id: "fantasy", style: "map" }, { id: "space", style: "star" }, { id: "mystery", style: "case" }, { id: "horror", style: "vigil" }, { id: "other", style: "paper" }];
METHODS: Method[];                                       // evening, villain, mystery, acts
loadTable(kind: string): Promise<Table | null>;          // loaded when a kind is chosen
roll(slot: Slot, table: Table | null, examples: string[], not?: string, random?: () => number): { text: string; from?: string };
```

`ideas` are patterns over `lists`: `"{name}, {a} {nature} {role}"`; `{a}` is *a* or *an* after the word that follows. `random` is `crypto.getRandomValues` unless given.

- [ ] **Step 1: Failing tests.** For every method: parses; questions, and what each becomes, as in the spec's tables (6, 7, 7 and 8 questions); stories from full, empty and rolled answers hold together (every scene reached from the first, `parseCampaign` gives the same back, what the spec calls secret isn't in `playerView`). For every table and slot: 500 rolls are non-empty, at most 90 characters, hold no `{`, never equal `not`; at least 200 different in 500 for `person`. Every list has a credit with a licence. No item has a word from the test's list of creatures in D&D's free rules, or from its list of dark subjects (slavery, torture, suicide, sexual violence, harm to children). "a hour", "an useful" never appear.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Write them. Fantasy: chosen from Ironsworn (`name`, `character/role`, `descriptor`, `goal`, `settlement/name`, `place`, `settlement/trouble`, `major_plot_twist`) and the Lazy GM document (starting places, threats, quests, names). Space: from Starforged (`characters/name`, `role`, `goal`, `sector_trouble`, `inciting_incident`, `planets/*/name`, `story_clue`, `story_complication`). Mystery and horror: written for this project, at least 20 items in every list. Credits hold the Lazy GM's own attribution text word for word, and `changes: "Chosen and shortened."`.
- [ ] **Step 4:** PASS, and read 20 rolled stories through with own eyes, five of each kind; rewrite what sounds wrong. **Step 5:** commit `Four methods and their ideas`.

### Task 6: The page, choosing, and starting empty

**Files:** Create `app/new/page.tsx`, `components/start/{Start,Choose}.tsx`, `lib/draft.ts`, `lib/draft.test.ts`, `e2e/start.spec.ts`; modify `CampaignList.tsx`, `e2e/{helpers,campaigns,size}.spec.ts`, `en.json`.

**Interfaces — Produces:** `type Draft = { method: string; kind: string; styleId: string; answers: Answers; rolled: string[] }`; `readDraft(): Draft | null` (null for anything broken), `keepDraft(d: Draft)`, `dropDraft()`, in `localStorage` under `gme-start`. Address: `/new?q=0…n` and `/new?done`.

- [ ] **Step 1: Failing tests.** Unit: a draft comes back as it was kept; a broken one, or one for a method that isn't there, gives null. Browser: New campaign → the four methods and Start empty; Start empty → name → an empty campaign as today; pressing Start twice quickly makes one campaign; choosing Mystery and then Space puts the page in Star chart; another look can be chosen; halfway and back to `/` and in again offers **Carry on** and **Start over**; the page works by keyboard alone; axe finds nothing; no sideways scroll at 320.
- [ ] **Step 2:** FAIL. **Step 3:** build. The name dialog moves here from the list. **Step 4:** PASS with every earlier browser test, and the limits above. **Step 5:** commit `A place to start`.

### Task 7: The questions, the die and the map

**Files:** Create `components/start/{Question,StoryMap}.tsx` with css; extend `start.spec.ts`.

**Interfaces — Produces:** `<StoryMap sketch={…} now={key} whole={boolean} onPick={(question: number) => void} />`, `<Question method index answers onChange onNext … />`.

- The map is one plane moved with `transform`; cards are buttons above an SVG of paths made with the app's `line()`. A new path is drawn from start to end, and a new card then appears, in the look's own `--gme-ms` times three and its `--gme-ease`. With reduced motion both are just there.
- People have a figure, places a mark of their own shape for the kind of thing it is (one simple drawing for a place, one for a group, one for a clue), all in the look's line.
- On a phone the map is a strip 180 px high with a button that opens it over the whole screen. An `aria-live="polite"` line says "Added: Ingrid, a person".
- The die turns for the look's `--gme-ms` times two while the field already has its idea. After rolling over own words, **Bring back mine** shows beside it.

- [ ] **Step 1: Failing browser tests:** every question of the mystery answered by typing and Enter, and each answer's card on the map at once; the lead uses "Saltholm"; Skip leaves the question's spot out and goes on; Back (button and the browser's) keeps what was written; reload keeps the place and the answers; the die gives different ideas in turn and its source line; Bring back mine; pressing a card goes to its question; the live line; 320 px with the largest answer; reduced motion gives no running animations (`document.getAnimations()` is empty); axe.
- [ ] **Steps 2–4:** FAIL, build, PASS. Look at it in all nine looks, at 1280 and 390.
- [ ] **Step 5: Measure** at 390 px with the processor slowed four times: answering and the map moving has no frame over 50 ms, and 95 of 100 under 34 ms. Write the numbers in the commit `Questions over a map that draws itself`.

### Task 8: Surprise me, and the finished story

**Files:** Create `components/start/Finish.tsx`; extend `Start.tsx`, `start.spec.ts`.

**Interfaces — Consumes:** `build`, `save(campaign, null)`, `dropDraft`. **Produces:** the campaign, opened at `/c?id=…&scene=<first>`.

- [ ] **Step 1: Failing browser tests:** Surprise me from the first question shows the whole map, piece by piece in at most four seconds, and a press anywhere or a key shows it all at once; a card's **Roll again** changes only that; the last question leads to the same view; the name is asked for here and may be left empty; **Open the story** opens the first scene with its title, prompts and people; the other scenes are linked on the board; one undo isn't offered there (the campaign starts with its story in it) and the list shows one campaign; Back from the story goes to the list, not to a second making; with storage refused it says so and the answers are still there.
- [ ] **Steps 2–5:** FAIL, build, PASS, commit `Surprise me, and stepping into the story`.

*Change from the spec:* it says one undo takes the built story away. The story is there from the campaign's first moment, so there is nothing before it to go back to; deleting the campaign does that.

### Task 9: Prompts and What's next in the story

**Files:** Create `components/{Asks,Next}.tsx` with css; modify `ScenePage.tsx`, `People.tsx`, `Story.tsx`, `en.json`; create `e2e/next.spec.ts`.

- [ ] **Step 1: Failing browser tests:** prompts stand above the text and are not in it; ✕ takes one away and undo brings it back; they stay while you write the first words and are gone when you leave the text after writing; they are not in either text file. What's next: a name written three times → **Place** makes the place, links the words and is one undo; "wants" opens the person; "unreached" opens the scene; "unfound" opens the clue; dismissing is remembered after reload; turning the box off and on again from the campaign menu; the box is under the outline on wide screens and phones, and can be folded; 320 px; axe.
- [ ] **Step 2:** FAIL. **Step 3:** build; `nextSteps` runs on a deferred copy of the campaign, so that it never holds up typing. **Step 4:** PASS, with `care.spec.ts` and `writing.spec.ts`, and typing in the 300-scene campaign as quick as before (measured). **Step 5:** commit `Prompts, and What's next`.

### Task 10: Credits, guide, acceptance

**Files:** Modify `Credits.tsx`, `app/credits/page.tsx`, `README.md`; create `docs/making-a-method.md`, `e2e/easy-start.spec.ts`.

- [ ] **Step 1: Failing tests:** the credits page shows every table's author, licence, `notice` word for word and `changes`; acceptance, as a stranger at 390 and 1280 px: from `/` through each of the four methods to a story that can be read from its first scene to its last by following the arrows, and with Surprise me in under a minute of real presses; offline after the page has loaded.
- [ ] **Step 2–3:** FAIL, build, PASS. The guide takes a reader from an empty file to a fifth method; follow it once to make a small trial method, then leave that out.
- [ ] **Step 4:** All checks: `npm run lint && npm run typecheck && npm test && npm run test:ui`, then all browser tests.
- [ ] **Step 5:** Commit `Credits and guide for the easy start`. Then the fresh review of the whole branch, and ask before it goes live.
