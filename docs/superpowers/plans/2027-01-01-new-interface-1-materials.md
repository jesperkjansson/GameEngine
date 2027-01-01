# New Interface, Step 1: Measuring and Materials — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Pixel look is made of wood and paper, by day and by night, and is shown to be quick enough.

**Architecture:** A script draws small pictures that are cut in nine and repeated. A style names its material and may have two sets of colours: one for what lies on the table itself, one for what is on paper. A surface in `ui` switches between them through CSS values, so every component inside follows. Looks without a material have one set and look as today.

**Tech Stack:** as the rest. The script needs Python with numpy, pillow and scipy; its pictures are kept in the repository, so building needs none of it.

**Spec:** `docs/superpowers/specs/2027-01-01-new-interface-design.md`

## Global Constraints

- A style can name a material that is built in, and still can't carry a picture, an address or a piece of CSS.
- One drawn pixel is 2 screen points under 768 wide, 3 up to 2199, 4 from 2200.
- Words need a contrast of 4.5 and frames 3, against the colours in the finished pictures.
- Script limits per page: 200, 200, 240, 480 KB. Pictures before a page can be used: 200 KB.
- The other eight looks don't change in this step.
- Nothing goes to `main`.

## Measured first, 1 January 2027

Processor slowed four times, 300 scenes, longest step in ms:

| | As today | With wood, paper and a picture on each card |
|---|---|---|
| Board, all in view: move | 242 | 73 |
| Zoom | 87 | 102 |
| Board, close: move | 87 | 56 |
| Open a scene | 98 | 83 |

60 cards with portraits: scrolling 9, opening a card 30 (phone). All pieces together: 12 KB. The materials cost no more than today's drawn lines, so they stay as rich as in the mockups. Runs differ by a few tens of ms; the test in Task 4 uses the limit 100 on the middle one of three.

## Review Focus

1. **A style from a stranger with a made-up material**: refused with a plain reason. (Task 2)
2. **Paper on paper on wood** (a dialog opened from a card): words have the colours of what they lie on. (Task 3)
3. **Uneven zoom, or a card an odd number of points wide**: no gaps with wood showing through. (Task 3)
4. **Forced colours and pictures that don't load**: everything can still be read. (Task 3)
5. **Night with a look that has no night**: looks as by day. (Task 2)

### Task 1: The pieces

**Files:** Create `scripts/draw-materials.py`, `packages/styles/materials/table/{day,night}/*.png`, `packages/styles/materials/table/shade.png`, `packages/styles/src/png.ts` (test help), `packages/styles/src/materials.test.ts`

**Produces:** `wood, paper, card, card-on, tile, tile-on, button, button-main` by day and night. Cut at: paper 16, card 10, tile 6, button 4. `readPng(path): { width; height; at(x, y): [r, g, b, a] }`

- [ ] Test: every piece exists by day and night; all of them together are under 60 KB; the middle of each, when laid beside itself, has no row or column that differs from its neighbours more than those inside do (no seam); corners outside the cut are see-through only at the very edge. Run `npx vitest run --project styles` → FAIL, no such file.
- [ ] Draw them. Run → PASS. Look at them at 3 times the size. Commit.

### Task 2: A style with a material

**Files:** Modify `packages/styles/src/{style,css,contrast,index}.ts`, `pixel/style.json`, `fonts.css`, `styles.test.ts`, `docs/making-a-style.md`; create `packages/styles/fonts/Pixelbasel.woff2` and its licence

**Produces:** `Style` has `material?: "table"`, `table?: Colours`, `night?: { colour: Colours; table: Colours }`. `styleToCss(style, night?: boolean)` gives `--gme-ink` and the rest as they are on the table, and the same as `--gme-paper-ink` and `--gme-table-ink`. `coloursOf(style, night?)` → `{ paper: Colours; table: Colours }`.

- [ ] Tests: a made-up material is refused; a colour in `table` or `night` is held to the same as others; without `table`, the two sets are the same; night of a style without one is its day; `problems` looks at both sets by day and night; ink, soft and secret on every colour that covers more than 2% of the middle of their picture is at least 4.5. → FAIL.
- [ ] Make it. Pixel's text font is Pixelbasel, whose letters the test reads from its own file. → PASS. Commit.

### Task 3: Surfaces

**Files:** Create `packages/ui/src/Surface/{Surface.tsx,Surface.module.css,Surface.stories.tsx}`, `packages/styles/materials/table.css`; modify `Frame`, `Button`, `Card`, `Dialog`, `StyleRoot`, `index.ts`, `.storybook/preview.tsx`, `apps/web/app/layout.tsx`

**Produces:** `<Surface kind="paper" | "card" | "tile" as? selected? className?>`, and `surface.paper` etc. for components that are one themselves. `StyleRoot` has `night?: boolean`, and is the wood.

- [ ] Stories, run in every style: a word on the table, on paper on the table, and on a card on that paper, each has the ink of what it lies on; a selected card is told apart without colour (its `data-selected`); a card 241.5 points wide has no see-through point in its middle row. → FAIL.
- [ ] Make them. In a style with no material a surface is today's frame. → PASS in `ui-paper`, `ui-pixel` and the seven others. Commit.

### Task 4: The app on the table, and its speed kept

**Files:** Modify `Page`, `Board`, `Story`, `People`, `ScenePage` styles; create `apps/web/e2e/speed.spec.ts`

- [ ] Test: with 300 scenes in Pixel and the processor slowed four times, moving the board, zooming, and opening a scene have no step over 100 ms (the middle one of three tries). Look at it fail by adding a step of 150 ms by hand, then take that away.
- [ ] Scene, people, outline and questions lie on paper; the board on wood. All browser tests pass in both sizes, in two halves.
- [ ] Screens of every page in Pixel by day and night, and one in each other look compared with before. Commit, push, show.
