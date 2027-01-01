# Game Master engine: design

Status: approved 1 January 2027. Working name: `gamemaster-engine`.

## What it is and why

An open source app where a game master builds a story and a campaign, brings any rule set, chooses or makes a visual style, and runs digital tabletop sessions with it. It grows out of Miracles & magicians but isn't tied to that game's rules, world or pixel look.

**Goals**
- Any game: the engine knows nothing about a particular rule set.
- Any look: starts as blank paper; pixel is one style among several, and people can make their own.
- Useful alone: a game master can write a whole campaign before anyone else joins, without an account.
- Easy to run and add to: rule sets and styles are files, not code.

**Not goals for now**
- A public service with sign-ups, a marketplace or payments.
- Replacing tactical virtual tabletops with walls, line of sight and lighting.
- Moving Miracles & magicians onto the engine. That can come later.

**It has failed if** adding a rule set needs changes to the engine, if a style only recolours the same screen, or if writing a scene takes more clicks than a notebook.

## Approaches

1. **New engine where rules and styles are data. Chosen.** Slower to the first screen, but the only one that can become "any game".
2. Copy Miracles & magicians and strip it. Quick start, but the pixel look and the rules are mixed into hundreds of places.
3. An add-on to Foundry. Least work, but every game master must buy Foundry, and it never gets its own look.

## The parts

| Part | What it does |
|---|---|
| Core | The shape of a campaign, a rule set and a style; dice; formulas. No screens. |
| Component library | Buttons, fields, cards, panels, dialogs, the board. Takes all its looks from the style. |
| Styles | One folder each: blank paper, pixel, and so on. |
| Rule sets | One folder each, with its licence and credit inside. |
| App | The screens, built only from the library. |

Every rule set, style and resource carries its source, licence and credit line. The credits page is made from those, and a check refuses anything without them.

## First piece: the story and campaign builder

A campaign holds chapters, scenes, people, places, items, groups, clues and handouts, plus loose ideas not placed yet.

- **Board:** scenes as cards, joined by lines that can say when ("if they search the beach").
- **Outline:** the same scenes in order, by chapter. Better on a phone.
- **Scene page:** free text. Typing a name links to that person or place, and makes it if it's new.
- **Only you can see this:** any part of a text can be marked secret. Secrets never leave the game master's side when players join later.
- **Search** across everything.
- **Files:** a campaign saves in the browser as you type, and exports to one file to keep or share, and to Markdown for reading or printing.

The builder is done when a game master can write a six-scene campaign, close the browser, come back, and move it to another computer.

## Rule sets as data

A rule set describes what a character has (stats, tracks, lists), how values follow from others (formulas), how to roll and read the result, conditions, and what a character sheet shows. Formulas use a small language of the engine's own: shared rule sets can never run code.

A story works without a rule set. Choosing one adds its sheets and rolls to the people in the story.

Order, smallest first, because each tests something new:
1. **Blank:** make your own.
2. **Fate:** words instead of numbers; its own dice.
3. **Ironsworn / Starforged:** moves and random tables; ready-made data exists.
4. **Blades in the Dark:** dice pools, clocks, a shared crew sheet.
5. **D&D 5e:** by far the largest; ready-made data exists.

The Miracles & magicians rules can become a rule set too, but only if the author of its world agrees.

## Styles as data

A style sets colours, fonts, line weight, corners, frames, textures, icons, motion and sound.

- **Blank paper** is the default: white, thin ink lines drawn slightly by hand, no decoration.
- **Pixel** follows. Only art that may be shared freely goes in.
- **Make your own:** change the values and see the page change. It warns when text becomes hard to read. A style is a file you can share.
- A second style is built from the start, not afterwards. It's the only way to know the library really is free of any one look.

## Quality

- The library is documented in Storybook, with each component in every style.
- Every component works by keyboard and screen reader, and respects reduced motion.
- Automatic checks on every change, and nothing is merged while they fail.
- English first, and all text ready to translate.

## Building materials

- Next.js, React and TypeScript, as in Miracles & magicians.
- Campaigns are stored in the browser. A database and accounts come with shared sessions, not before.
- React Flow for the board, Tiptap for the text, React Aria for controls, Style Dictionary for style values. All free licences, see below.

## Order of work

1. Core, library basics, blank paper, story builder.
2. Rule set format, blank rule set, Fate, character sheets.
3. Sessions: invite by code, show scenes and handouts, dice, notes, initiative.
4. Style maker and the full pixel style.
5. Ironsworn, Blades and D&D 5e.

Each step gets its own plan and is usable by itself.

## Free resources, checked 29 December 2026

**Rules** (publishers' own pages)

| Source | Licence |
|---|---|
| D&D SRD 5.2.1 | CC-BY 4.0. Only the SRD, not the rest of the books. |
| Fate Core, Accelerated, Condensed | CC-BY 3.0; use the official download, not the website's text |
| Blades in the Dark SRD | CC-BY |
| Ironsworn SRD, asset cards, oracle tables; Starforged Reference Guide | CC-BY 4.0. The full rulebooks are non-commercial. |
| Basic Roleplaying | ORC |
| Cairn | CC-BY-SA 4.0: adaptations must use the same licence, so it's kept as a separate package |

**Rules as ready data**

| Source | Licence |
|---|---|
| Datasworn (Ironsworn) | CC-BY 4.0 |
| Datasworn (Starforged) | Mixed CC-BY and non-commercial; take only the CC-BY parts |
| 5e-database, Foundry's dnd5e | MIT for the code; which SRD version the content comes from must be checked before use |

**Art, icons, maps, sound**

| Source | Licence |
|---|---|
| Game-icons.net | CC-BY 3.0, some public domain |
| Lucide / Tabler icons | ISC / MIT |
| Kenney (art, interface, sounds) | CC0 |
| Dyson Logos "Commercial Maps", 707 maps | Free, also commercially, with credit |
| Azgaar's Fantasy Map Generator | MIT |
| Rijksmuseum | Mostly CC0 or public domain; marked per picture |
| Incompetech music | Free with credit |
| Freesound, OpenGameArt | Differs per file; check each |

**Code**

| Source | Licence |
|---|---|
| React Flow, Tiptap, Konva, PixiJS, Yjs, dice-box, rpg-dice-roller, Storybook | MIT |
| React Aria, Style Dictionary, Drizzle | Apache 2.0 |

**Not usable, although they look free**
- Tabletop Audio: non-commercial and no changes allowed.
- Forgotten Adventures: commercial use needs its own licence.
- tldraw: its own licence, not open source.
- MapTool: AGPL, so its code can't go into an MIT project.
- The music in Miracles & magicians: may not be passed on as files.

**Not confirmed yet:** The Met, Smithsonian, 2-Minute Tabletop, Heroic Maps, Watabou's generators, Year Zero Engine, Dungeon World.

This is a reading of the licence pages, not legal advice.
