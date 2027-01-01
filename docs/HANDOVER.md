# Handover: the Game Master engine

Written 1 January 2027, for whoever carries on. Start here, then read the design of the new interface.

## Where things are

| What | Where |
|---|---|
| Code | `main` is what's live. All new work is on **`new-interface`** |
| Live | https://gameengine-two.vercel.app. Vercel publishes whatever reaches `main` |
| Design being built | `docs/superpowers/specs/2027-01-01-new-interface-design.md`, approved, with pictures |
| Designed, built afterwards | `docs/superpowers/specs/2027-01-01-map-maker-design.md`, approved |
| Designs and plans of what's done | `docs/superpowers/specs` and `docs/superpowers/plans` |
| Guides for others | `docs/making-a-style.md`, `making-a-method.md`, `making-rules.md` |

**Live today:** stories in chapters and scenes, a board, people and places, search, undo, files; an easy start with four methods; nine looks; rule sets as data (Fate Condensed, Ironsworn, Starforged, Blades in the Dark, fifth edition, an empty sheet), with sheets and rolls.

## The new interface: things on a table

| Step | What | State |
|---|---|---|
| 1 | Measuring, and Pixel's wood, paper, cards and buttons by day and night | **Done on the branch**, not live |
| 2 | Pictures: choosing them out, words for each, one sheet for the owner to strike from, the chooser | **Next** |
| 3 | First page and new campaign | |
| 4 | People and places, peeking at a card | |
| 5 | Story, board and scene, dragging people into scenes | |
| 6 | Sheets, and the dice engine from Miracles & magicians | |
| 7 | Play mode, showing the players, session notes, turn order | |
| 8 | Rules, Look, credits, text size, print, all nine looks, one fresh reviewer over everything | |

Each step gets a plan of its own first. The owner sees screens of a step before the next begins. **Nothing goes to `main` until the owner says so.**

After that: the map maker, materials for the other eight looks one at a time, making your own style, sharing a session.

### What step 1 left behind

- `scripts/draw-materials.py` draws every piece. Change the script, not the pictures: `python3 scripts/draw-materials.py packages/styles/materials/table` (needs numpy, pillow and scipy).
- `packages/styles/materials/materials.css` puts them on anything with `data-surface="paper | card | tile | button"`. What lies on a surface gets that surface's colours by itself.
- `Surface` in `packages/ui`, and `night` on `StyleRoot`. Night has no switch in the app yet, that's step 8. See it in Storybook, in the toolbar.
- A look inside another, as where looks are chosen, keeps to itself through `@scope`. An older browser without it shows lines instead of pictures.
- The first page, `/new` and credits are still Blank paper. Step 3 changes that.
- Digits in Pixel's titles come from the text font, since the title font's 2 looks like an 8. They are thinner than the letters beside them.

## Running and checking

```
npm install
npm run dev
npm run lint && npm run typecheck
npm test                                   # core, rules, styles, starts, web
npm run test:ui                            # components in Blank paper and Pixel
GME_LOOKS=map,terminal npx vitest run --project "look-*"     # also star, case, vigil, plan, picture
npm run build
cd apps/web
npx playwright test --trace off --shard 1/2                  # then 2/2, one after the other
SHOTS=pixel npx playwright test --trace off shots            # pictures of every page
```

- **Build before the browser tests.** They run on what's in `apps/web/out` and say nothing if it's old.
- `e2e/speed.spec.ts` holds the speed: 300 scenes, a processor slowed four times, no step over 100 ms. Last: zoom 56 to 65, moving the board 88 to 89, opening a scene 93. There is little to spare, so look at it after each step. It hasn't been tried on a real phone.
- `e2e/size.spec.ts` holds the scripts each page loads: first page 200 KB, credits 200, new 240, a scene 480. They are nearly full. Load new things after the page, and don't raise a limit without asking.
- Last full run: 673 code tests, 693 component tests in all nine looks, 293 browser tests. All passed.

## What the owner has decided

- **Speed comes first.** Then that it's rich, gamelike and easy to start with.
- **No AI** in the engine. Lists and generators instead.
- **No points, medals or loose ornaments.** Everything on the table does something. Things move where something happens, and not otherwise.
- New ideas are shown first, not just built. Choices are best asked as a short list with a recommendation.
- Art must not look made by AI, and must be the same size of pixel on every screen.
- Rules and other material must be free to pass on, and credited.
- The dice are the ones built for Miracles & magicians, **used as they are**. Don't draw new ones.
- The map maker doesn't use WebGL, makes worlds, towns and dungeons with one tool, starts from a drawn map by built-in generators, and is drawn in layers.
- Sprite Fusion: the key is for later. Don't ask until the owner brings it up. Never put a key in the code or in a chat.

## What comes from Miracles & magicians

That's another, private repository. **Read from it, never write to it.** The engine only pushes here.

- **Pictures:** about 400 portraits, 49 things and 30 places. The peoples and places made up for that game stay out, and so do its texts, rules and music. The owner has the list, and strikes from one sheet before anything is released.
- **Dice:** `@3d-dice/dice-box` 1.1.4, with `app/lib/sharedDice.ts`, `diceStyles.ts` and `diceDust.ts`, the themes in `public/assets/dice-box` and the sounds `dice-throw-1` to `3` (CC0). Tried in the new tray: it starts in 0.2 to 0.3 s. One box for the whole visit, moved to where it's needed. Scale 11 on a desktop, 20 in the phone's tray. About 570 KB, loaded after the page has settled. The dice that are seen decide the number, so `throwDice` gets its `random` from them.
- dice-box is MIT and BabylonJS Apache-2.0. Their notices must come along.

## Known, and not fixed

- `playerView` has every kind of sheet in it, also those no hero uses. **Fix before step 7 shows the players anything.**
- Two tabs share one unfinished easy start, and the last one written to wins.
- Ready-made rows in a list don't follow when a column's choices are moved.
- A track whose length divides by nothing gives the wrong reason.
- There's no button to get a changed game back as it came.
- A scene opened beside the board makes the board small on a laptop. Step 5 lays this out anew.

Don't read code under GPL or AGPL for the town generators (Watabou's and those built on it): the engine is in the public domain.
