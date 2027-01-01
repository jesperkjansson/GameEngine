# GameEngine

A place for game masters to build their stories: scenes, the ways between them, and everyone the players will meet. For any tabletop game.

**Here so far: the story and campaign builder, and rules with sheets and dice.** Playing together at a table isn't here yet. It's described in [the design](docs/superpowers/specs/2026-12-29-gamemaster-engine-design.md).

## What you can do

- Begin with a few questions instead of an empty page. Choose one of four well-tried ways to build a story, answer what you like and roll dice for the rest. The answers become scenes, people and places. No AI is used, and your own words are never changed. Or start empty, or [make a method of your own](docs/making-a-method.md).
- See what would make the story better next, such as a clue nobody can find. Hide it if you'd rather not.
- Write a campaign as chapters and scenes, in an outline or on a board with lines between the scenes.
- Name people, places and things with `@` while you write. Each gets a page of its own that shows where it's named.
- Choose the rules you play by: Fate, Ironsworn, Starforged, Blades in the Dark or fifth edition. Your heroes get sheets to fill in, and you roll from them. Change the sheet as you like, or [make a game of your own](docs/making-rules.md), and save it to a file for others.
- Mark text only you should see. It's left out when you save a version for the players, and so are your short notes on scenes and people, loose ideas and what the arrows say.
- Find any word with Ctrl+K, and undo anything with Ctrl+Z.
- Choose one of nine styles, from blank paper to star chart. Or [make your own](docs/making-a-style.md).

Your campaigns are saved in your browser, on your computer, and aren't sent anywhere. To move one, or to keep a copy, save it to a file. If you clear your browser's data, the campaigns go with it.

## Run it

You need [Node](https://nodejs.org) 22 or later.

```
npm install
npm run dev
```

Then open http://localhost:3000.

## Work on it

| Part | What it is |
|---|---|
| `packages/core` | what a campaign is and every change you can make to it. No screen, no browser |
| `packages/styles` | the styles, as values, and the check that they can be read |
| `packages/rules` | the games: what a sheet has, formulas, dice, and every change you can make to them |
| `packages/starts` | the ways to begin a story, the ideas for the dice, and how answers become a campaign |
| `packages/ui` | buttons, fields, cards and the rest, which look as the style says |
| `apps/web` | the app |

| Command | What it does |
|---|---|
| `npm run storybook` | shows every component, in every style |
| `npm test` | campaigns, rules, styles and ways to begin |
| `npm run test:ui` | every component, in a browser |
| `npm run build && npm run test:e2e` | the whole app, in a browser |
| `npm run lint` and `npm run typecheck` | the code itself |

The browser tests need Chromium once: `npx playwright install chromium`.

`npm run build` makes plain files in `apps/web/out`, which any web host can serve.

## Licence

The engine is in the public domain ([the Unlicense](LICENSE)): do what you like with it. The fonts and packages it uses have licences of their own, and so do the games whose rules come with it. They're listed on the app's credits page.
