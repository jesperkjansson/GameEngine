# Making a style

A style decides how the engine looks, and nothing it can do. It's one small file of values: colours, fonts, lines, corners, grid and movement. You don't need to write any code for it beyond two lines that say it's there.

You need the engine running on your computer: see [the README](../README.md).

## 1. Start from one that exists

Copy `packages/styles/src/paper` to a folder of its own, named after your style in small letters, such as `packages/styles/src/night`. Open its `style.json` and change `id` to the folder's name and `name` to what people will see.

Then tell the engine about it in `packages/styles/src/index.ts`, beside the others:

```ts
import nightData from "./night/style.json";
// …
export const night = own(nightData);
export const STYLES: Style[] = [paper, pixel, night];
```

## 2. Look at it while you change it

```
npm run storybook
```

Pick your style with the paintbrush at the top. Every button, field and card is there, and changes as you save the file. If a value isn't allowed, the page stops and says which one.

## 3. The values

Colours are written like `#1d1d1b`.

| Value | What it is |
|---|---|
| `colour.ground`, `colour.sheet` | the page, and what lies on it: cards, dialogs, the text you write |
| `colour.ink`, `colour.soft` | words, and quieter words |
| `colour.line`, `colour.faint` | frames, and the thin lines between rows |
| `colour.mark`, `colour.onMark` | what is chosen or most important, and the words on it |
| `colour.secret` | "only I can see this" |
| `type.text`, `type.title` | the names of the fonts |
| `type.size` | the size of ordinary text, 13 to 24 |
| `material` | `table` draws the page as wood with paper and cards on it, from the pictures in `packages/styles/materials`. Leave it out for lines only |
| `table` | with a material: the same colours once more, for what lies straight on the table. `colour` is then for paper and cards |
| `night` | with a material: `colour` and `table` again, for a dim room |
| `line.width` | how thick frames are, 1 to 6 |
| `line.wobble` | how far a line strays from straight, as if drawn by hand, 0 to 8. Only with square corners |
| `corner.kind` | `square`, `round`, `stepped` (like pixels) or `cut` |
| `corner.size` | how much of the corner it takes, 0 to 24 |
| `grid` | the board's paper: `dots`, `lines` or `none` |
| `motion.ms` | how long a movement takes, 0 to 1000. Nothing moves for people who have asked their computer for less movement |
| `motion.steps` | movement in that many jumps, like old games. `null` is smooth |
| `credits` | who made what, where it's from (an `https` address) and its licence. At least one |

## 4. A font

Use a font that is free to pass on. Those at [Fontsource](https://fontsource.org) say which licence they have; most have the OFL-1.1. To add one:

```
npm install -w packages/styles @fontsource/vollkorn
```

Then add a line for each weight, 400 and 700, to `packages/styles/fonts.css`:

```css
@import "@fontsource/vollkorn/400.css";
@import "@fontsource/vollkorn/700.css";
```

Write the font's name in `type`, just as Fontsource has it, and its maker and licence in `credits`. The engine's credits page shows what you write there.

## 5. Check it

```
npm run test -w packages/styles
```

This checks that the style is whole and that every word in it can be read. If it says `soft on sheet`, those two colours are too close: words need a contrast of 4.5 to 1, frames 3 to 1.

One test lists the styles that come with the engine. Add yours to that list, in `packages/styles/src/styles.test.ts`.

Then run `npm run dev`, open a campaign and choose your style under Style.

## 6. Say a few words about it

If you want a line of description under its name in the app, add `"style.night": "…"` to `apps/web/lib/messages/en.json`, and `night: "style.night"` to `ABOUT` in `apps/web/components/StylePicker.tsx`.
