# Story Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A game master can write a campaign of linked scenes, people and places in the browser, close it, come back, and move it to another computer.

**Architecture:** An npm workspace with four packages: `core` (data and rules for changing it, no screens), `styles` (looks as data), `ui` (components that take their looks from a style) and the app `web`. A campaign is one plain object; every change is a pure function from campaign to campaign. Nothing needs a server.

**Tech Stack:** TypeScript, React 19, Next.js 16, Zod 4, Zustand 5, idb 8, React Flow 13, Tiptap 3, React Aria Components 1, Storybook 11, Vitest 5, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-29-gamemaster-engine-design.md` (approved by the user; step 1 of its "Order of work")

## Global Constraints

- The engine knows nothing about a particular rule set. No stats, dice or game words in this plan's code.
- Only `styles` holds colours, fonts, line weights and corners. A raw colour value in `ui` or `web` fails the lint.
- Blank paper is the default style: white, thin ink lines drawn slightly by hand, no decoration. Pixel is built alongside it from the start.
- Nothing from Miracles & magicians: no text, rules, art or music.
- Every style and resource carries source, licence and credit line; a check refuses anything without them.
- Every component works by keyboard and screen reader, and respects reduced motion. Text contrast at least 4.5:1.
- English first; every visible word goes through `t()`.
- No accounts, no database, no network calls while writing.
- Screens work from 320 px wide. On screens under 768 px the outline is shown first, not the board.
- Scripts loaded, compressed: list of campaigns at most 180 KB, story page at most 380 KB.

## Changes from the design

- **Style Dictionary is left out.** Styles must change while you look at them, so they are read by the app itself, not prepared beforehand.

## Review Focus

1. **The same campaign open in two tabs:** the older tab must not overwrite newer work; it says so and offers to load the newer one. (Task 6)
2. **A broken, foreign or newer file is opened:** a plain message, and nothing already saved changes. (Task 6)
3. **A scene or person is deleted that others point to:** arrows go, mentions turn into plain text, and one undo brings everything back. (Task 2, Task 3)
4. **The tab is closed straight after typing:** the last words are there on return. (Task 6)
5. **The browser refuses to store** (private window, full disk): the page says the work isn't being saved and offers the file. (Task 6)

## Files

```
packages/core/src/   campaign.ts  ops.ts  history.ts  text.ts  markdown.ts  search.ts
packages/styles/src/ style.ts  css.ts  contrast.ts  paper/style.json  pixel/style.json
packages/ui/src/     one folder per component: Component.tsx, .module.css, .stories.tsx
apps/web/lib/        store.ts  storage.ts  files.ts  i18n.ts  messages/en.json
apps/web/app/        page.tsx (campaigns)  c/page.tsx (one campaign, id in ?id=)
apps/web/components/ Outline  ScenePage  TextEditor  Board  People  SearchBox  StylePicker
```

---

### Task 1: Project and the shape of a campaign

**Files:** Create root `package.json`, `tsconfig.base.json`, `eslint.config.mjs`, `.github/workflows/ci.yml`, `README.md`, `CONTRIBUTING.md`, `LICENSE`, `packages/core/src/campaign.ts`; Test `packages/core/src/campaign.test.ts`

**Interfaces — Produces:**
```ts
type Id = string;
type Kind = "person" | "place" | "item" | "group" | "clue" | "handout";
type Doc = { type: "doc"; content: Node[] };            // Tiptap's JSON
type Scene = { id: Id; title: string; summary: string; body: Doc; at: { x: number; y: number } };
type Entity = { id: Id; kind: Kind; name: string; note: string; body: Doc };
type Link = { id: Id; from: Id; to: Id; when: string };  // between scenes
type Chapter = { id: Id; title: string; sceneIds: Id[] };
type Idea = { id: Id; text: string };
type Campaign = { format: "gme-campaign"; version: 1; id: Id; name: string; styleId: string;
  rulesId: string | null; updatedAt: number; chapters: Chapter[]; scenes: Record<Id, Scene>;
  entities: Record<Id, Entity>; links: Link[]; ideas: Idea[] };
newCampaign(name: string): Campaign                      // one chapter, one empty scene, style "paper"
parseCampaign(data: unknown): { ok: true; campaign: Campaign } | { ok: false; reason: "not-a-campaign" | "newer" | "broken" }
```

- [ ] **Step 1: Set up the workspace** with scripts `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `storybook`. CI runs lint, typecheck, test, build and test:e2e as separate jobs, 15 minutes at most each. Use the newest TypeScript that typescript-eslint supports.
- [ ] **Step 2: Write the failing tests**
```ts
expect(parseCampaign(structuredClone(newCampaign("Skarv")))).toMatchObject({ ok: true });
expect(parseCampaign({ hello: 1 })).toEqual({ ok: false, reason: "not-a-campaign" });
expect(parseCampaign({ ...newCampaign("x"), version: 2 })).toEqual({ ok: false, reason: "newer" });
expect(parseCampaign({ ...newCampaign("x"), scenes: 5 })).toEqual({ ok: false, reason: "broken" });
```
Also: a link to a scene that doesn't exist, and a chapter listing one, are dropped on reading; a scene in no chapter is put last in the first chapter.
- [ ] **Step 3:** Run `npm test -w packages/core`. Expected: FAIL, `parseCampaign` is not defined.
- [ ] **Step 4:** Implement `campaign.ts` with Zod.
- [ ] **Step 5:** Run again. Expected: PASS. `npm run lint && npm run typecheck` clean.
- [ ] **Step 6: Commit** `The project, and the shape of a campaign`

### Task 2: Changing a campaign, and undo

**Files:** Create `packages/core/src/ops.ts`, `history.ts`; Test `ops.test.ts`, `history.test.ts`

**Interfaces — Consumes:** Task 1 types. **Produces** (each returns a new campaign; the input is never changed):
```ts
addChapter(c, title); renameChapter(c, id, title); removeChapter(c, id)   // its scenes move to the previous chapter
addScene(c, chapterId, init?: Partial<Pick<Scene, "title" | "at">>): { campaign: Campaign; id: Id }
editScene(c, id, patch: Partial<Omit<Scene, "id">>); removeScene(c, id); moveScene(c, id, chapterId, index)
addLink(c, from, to, when?); editLink(c, id, when); removeLink(c, id)
addEntity(c, kind, name): { campaign: Campaign; id: Id }; editEntity(c, id, patch); removeEntity(c, id)
addIdea(c, text); removeIdea(c, id); ideaToScene(c, id, chapterId)
type History = { past: Campaign[]; now: Campaign; future: Campaign[] };
record(h, next: Campaign, merge?: string): History; undo(h); redo(h)
```

- [ ] **Step 1: Write the failing tests:** `removeScene` also takes its links and its place in the chapter; `removeChapter` loses no scene, and the last chapter can't be removed; `addLink` ignores a scene linked to itself and a pair already linked; `moveScene` within and between chapters; the input deep-equals its copy after every operation; 200 records keep 100 steps; two records with the same `merge` key within 1 second are one undo step; undo then redo gives the same campaign.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `Changing a campaign, with undo`

### Task 3: Text with names and secrets

**Files:** Create `packages/core/src/text.ts`, `markdown.ts`, `search.ts`; Modify `ops.ts` (`removeEntity`); Test one file each

**Interfaces — Produces:**
```ts
// Two nodes of our own: { type: "mention", attrs: { id, label } } and { type: "secret", content: Node[] }
plain(doc: Doc): string
mentionsIn(doc: Doc): Id[]                       // in order, without repeats
withoutSecrets(doc: Doc): Doc
unmention(doc: Doc, id: Id): Doc                 // the name stays, as plain text
playerView(c: Campaign): Campaign
toMarkdown(c: Campaign, for: "me" | "players"): string
search(c: Campaign, query: string, limit?: number): { kind: "scene" | Kind | "idea"; id: Id; title: string; extract: string }[]
```

- [ ] **Step 1: Write the failing tests**
  - `playerView` of a campaign with the word `BETRAYAL` in a secret, a link's `when`, an idea, and the note of a person named only inside a secret: `JSON.stringify(result)` doesn't contain `BETRAYAL`, that person is gone, and a person named in open text is still there without their `note`.
  - A secret nested in a list is removed too.
  - `removeEntity` leaves "Ingrid Moe" as plain text wherever she was mentioned.
  - `toMarkdown(c, "me")` marks secrets as quotes beginning "Only for the game master:"; for `"players"` they're absent.
  - `search` ignores case and accents ("sjogren" finds "Sjögren"), puts title matches first, and returns nothing for an empty query.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `Text with names and secrets, Markdown and search`

### Task 4: Styles as data

**Files:** Create `packages/styles/src/{style,css,contrast}.ts`, `paper/style.json`, `pixel/style.json`; Test `styles.test.ts`

**Interfaces — Produces:**
```ts
type Credit = { what: string; author: string; source: string; licence: string };
type Style = { id: string; name: string; colour: { ground; sheet; ink; soft; line; faint; mark; onMark; secret: string };
  type: { text: string; title: string; size: number }; line: { width: number; wobble: number };
  corner: { kind: "square" | "round" | "stepped" | "cut"; size: number }; grid: "dots" | "lines" | "none";
  motion: { ms: number; steps: number | null }; credits: Credit[] };
parseStyle(data: unknown): { ok: true; style: Style } | { ok: false; reason: string }
styleToCss(s: Style): Record<`--gme-${string}`, string>
contrast(a: string, b: string): number; problems(s: Style): { pair: string; ratio: number }[]
STYLES: Style[]
```
Values, from the approved sketches:

| | ground | sheet | ink | soft | line | faint | mark | onMark | secret | font | size | line | corner |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| paper | #fff | #fff | #1d1d1b | #5f5f5a | #1d1d1b | #b9b9b2 | #1d1d1b | #fff | #1d1d1b | Atkinson Hyperlegible | 15 | 1.5, wobble 4 | square 0 |
| pixel | #1c1512 | #2b1f19 | #f3e3c4 | #c3a983 | #d99a3d | #6b4a2c | #e8a83f | #1c1512 | #e58a72 | Pixelify Sans | 16 | 3, wobble 0 | stepped 6 |

- [ ] **Step 1: Write the failing tests:** both styles parse; `problems()` is empty for both; a style with an empty `credits` or a credit without a licence is refused; `contrast("#000", "#fff")` is 21; a colour value holding `url(` or `;` is refused, because styles will be shared between strangers.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement; fonts come from `@fontsource` (OFL), packed with the app. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `Styles as data: blank paper and pixel`

### Task 5: Component library

**Files:** Create `packages/ui/src/{Button,IconButton,TextField,Frame,Card,Row,Tabs,Menu,Dialog,Notice,StyleRoot}/`, `packages/ui/.storybook/`; Test through stories

**Interfaces — Consumes:** `styleToCss`. **Produces:**
```tsx
<StyleRoot style={Style}>                     // sets the variables and reduced motion for everything inside
<Button kind="main" | "plain" | "quiet" onPress isDisabled>
<IconButton label icon onPress>
<TextField label value onChange multiline? error?>
<Frame selected? as?>                         // the one place that draws a border, in the style's corners and wobble
<Card title text footer? selected? onPress?>
<Row title note onPress?>   <Tabs items selected onSelect>   <Menu label items>
<Dialog title isOpen onClose actions>   <Notice kind="info" | "problem" action?>
```

- [ ] **Step 1: Write stories** for each component: resting, focused, disabled, long text (60 letters without a space), and inside 240 px. A toolbar control switches style. Stories are run as tests in both styles with the accessibility check set to fail.
- [ ] **Step 2: Write behaviour tests:** `Dialog` traps focus, closes on Escape and gives focus back; `Menu` opens with Enter and moves with arrows; every press target is at least 44 px on touch.
- [ ] **Step 3:** Run `npm test -w packages/ui`. Expected: FAIL. **Step 4:** Implement on React Aria Components. **Step 5:** Run. Expected: PASS in both styles.
- [ ] **Step 6:** Add the lint rule refusing colour values in `ui` and `web`. Run it on a file containing `#fff`. Expected: an error naming the file.
- [ ] **Step 7: Commit** `Component library, in two styles`

### Task 6: Saving, and campaign files

**Files:** Create `apps/web/lib/{storage,files,store}.ts`; Test one file each, with `fake-indexeddb`

**Interfaces — Consumes:** Tasks 1 and 2. **Produces:**
```ts
listCampaigns(): Promise<{ id: Id; name: string; updatedAt: number }[]>
load(id): Promise<Campaign | null>; remove(id): Promise<void>
save(c, knownUpdatedAt: number | null): Promise<"saved" | "newer-elsewhere" | "cannot-store">
toFile(c): { name: string; blob: Blob }             // "skarv-light.campaign.json"
fromFile(f: File): Promise<ReturnType<typeof parseCampaign>>
useCampaign: { campaign; status: "saved" | "saving" | "newer-elsewhere" | "cannot-store"; open(id); change(fn, merge?); undo(); redo() }
```

- [ ] **Step 1: Write the failing tests**
  - A change is stored within 500 ms; a page hidden before that stores at once.
  - Two stores open the same campaign; A saves, then B changes: B's status is `"newer-elsewhere"` and the stored campaign is A's.
  - When IndexedDB throws, status is `"cannot-store"` and the campaign in memory is intact.
  - `fromFile` of text, of an empty file and of a version 2 file gives `broken`, `broken` and `newer`; the stored list is unchanged.
  - A campaign saved to a file and opened again is deep-equal. Opening one whose id already exists gives it a new id and the name "… (copy)".
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `Campaigns save by themselves and travel as files`

### Task 7: The app's frame, and the list of campaigns

**Files:** Create `apps/web/app/{layout,page}.tsx`, `c/page.tsx`, `lib/i18n.ts`, `lib/messages/en.json`, `components/StylePicker.tsx`; Test `apps/web/e2e/campaigns.spec.ts`

**Interfaces — Consumes:** Tasks 4–6, `toMarkdown`. **Produces:** `t(key: MessageKey, vars?): string`; the campaign page with tabs Story, People and places, Style, a slot for each, and a line saying "Saved", "Saving" or what's wrong.

Rules and "Play this session" from the sketch are left out until they do something.

- [ ] **Step 1: Write the failing test:** start with no campaigns and see "No campaigns yet." with "New campaign" and "Open a file"; make "The Skarv light"; choose Pixel under Style and see the page change; reload, and the name and style remain; save it to a file, delete it (a dialog asks first), open the file, and it's back; save it as Markdown for yourself and for players, and only the first holds the secret.
- [ ] **Step 2:** Run `npm run test:e2e -- campaigns`. Expected: FAIL. **Step 3:** Implement. **Step 4:** Run. Expected: PASS at 320, 390 and 1440 px, with no sideways scrolling.
- [ ] **Step 5: Commit** `The list of campaigns, and choosing a style`

### Task 8: Outline and scene page

**Files:** Create `apps/web/components/{Outline,ScenePage,TextEditor}.tsx`; Test `apps/web/e2e/writing.spec.ts`

**Interfaces — Consumes:** `useCampaign`, `mentionsIn`, `ui`. **Produces:** `<TextEditor value={Doc} onChange people={Entity[]} onCreate(kind, name): Id>`; the open scene kept in the address as `&scene=<id>`.

- [ ] **Step 1: Write the failing test:** in an empty campaign, press Enter in the outline to add scenes and type their titles without touching the mouse; write in a scene; type `@Ingrid`, choose "New person: Ingrid", and she's listed under "In this scene"; select a paragraph, press "Only I can see this", and it's framed with that label; add "Leads to" another scene with "if they search the beach"; move a scene to another chapter by keyboard; Ctrl+Z steps back through it all; reload, and everything is there.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement. Tiptap with StarterKit, Mention and a `secret` block node matching Task 3. Typing in one field is one undo step per second of writing. **Step 4:** Run. Expected: PASS, also on a 390 px touch screen.
- [ ] **Step 5: Commit** `Writing scenes, with names and secrets`

### Task 9: The board

**Files:** Create `apps/web/components/Board.tsx`; Test `apps/web/e2e/board.spec.ts`

**Interfaces — Consumes:** `useCampaign`, `Card`. Loaded only when shown.

- [ ] **Step 1: Write the failing test:** six scenes show as cards with title, summary and counts ("2 people, 1 clue, 1 secret"); drag a card and it stays there after reload; draw a line from one to another and name it; Tab reaches each card, arrows move it, Enter opens it; double-click empty paper makes a scene there; deleting a card takes its lines, and one undo brings them back.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement on React Flow, keeping its credit visible. New scenes are placed beside the last one, never on top. Lines take the style's width, wobble and steps. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Measure** with 200 scenes and 300 lines on a slowed processor (4×): dragging one card, no frame over 50 ms. Record the figure in the commit message.
- [ ] **Step 6: Commit** `The board`

### Task 10: People and places, ideas and search

**Files:** Create `apps/web/components/{People,SearchBox}.tsx`; Modify `Outline.tsx` (loose ideas); Test `apps/web/e2e/people.spec.ts`

**Interfaces — Consumes:** `search`, `mentionsIn`, `removeEntity`, `ideaToScene`.

- [ ] **Step 1: Write the failing test:** the list groups by the six kinds; a person's page shows which scenes name them, and each opens; renaming Ingrid changes her name in every scene; deleting her leaves plain text; Ctrl+K finds a word inside a scene and opens it; an idea is added and made into a scene.
- [ ] **Step 2:** Run. Expected: FAIL. **Step 3:** Implement; a mention shows the person's current name, its `label` is only for when they're gone. **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `People and places, loose ideas and search`

### Task 11: The whole way through, and ready to share

**Files:** Create `apps/web/e2e/acceptance.spec.ts`, `apps/web/app/credits/page.tsx`, `scripts/check-size.mjs`, `docs/making-a-style.md`; Modify `README.md`, `ci.yml`

- [ ] **Step 1: Write the acceptance test:** the spec's own measure. Write a six-scene campaign, close the browser, come back, save it to a file, open it in a fresh browser, and compare the two campaigns.
- [ ] **Step 2: Accessibility check** of every page in both styles. Expected: no faults.
- [ ] **Step 3: Size check** with the limits above, run in CI. Expected: PASS; with a limit set to 1 KB it fails and names the page.
- [ ] **Step 4: Credits page** built from every style's credits and the packages' licences.
- [ ] **Step 5:** `making-a-style.md`: follow it from start to end to make a third style, and correct it wherever it didn't hold.
- [ ] **Step 6: Commit** `The story builder, from first scene to another computer`
