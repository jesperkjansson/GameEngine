# Making a method

A method is a way to begin a story: a few questions, and what each answer becomes. It's one file of words. You don't need to write any code beyond two lines that say it's there.

You need the engine running on your computer: see [the README](../README.md).

## 1. A small one that works

Save this as `packages/starts/src/methods/journey.json`:

```json
{
  "id": "journey",
  "name": "A journey",
  "about": "From one place to another, with something in the way.",
  "length": "One session",
  "chapters": [""],
  "questions": [
    {
      "id": "goal",
      "ask": "Where are they going?",
      "examples": ["Farhaven, where the ships leave", "The top of the white mountain", "Home"],
      "ideas": "place"
    },
    {
      "id": "trouble",
      "ask": "What stops them halfway?",
      "lead": { "text": "It's a long way to {goal}.", "without": "It's a long way." },
      "examples": ["The bridge is gone", "Someone has been here before them", "It starts to snow"],
      "ideas": "obstacle"
    }
  ],
  "things": [
    { "key": "halfway", "type": "scene", "from": "trouble", "title": "Halfway there", "col": 0, "row": 1, "leads": ["arrive"], "asks": ["What can they do about it?"] },
    { "key": "arrive", "type": "scene", "title": "They arrive", "col": 1, "row": 1, "holds": ["goal"], "asks": ["What isn't as they expected?"] },
    { "key": "goal", "type": "place", "from": "goal", "title": "Where they're going", "col": 1, "row": 3, "asks": ["What do they see first?"] }
  ]
}
```

Then tell the engine about it in `packages/starts/src/index.ts`:

```ts
import journey from "./methods/journey.json";
// …
export const METHODS = [evening, villain, mystery, acts, journey] as Method[];
```

Press **New campaign** and it's there.

## 2. Questions

| Value | What it is |
|---|---|
| `id` | a short name of its own, used below |
| `ask` | the question. Short, and about the story, never about the engine |
| `lead` | a line above the question that carries the story on. `{goal}` is the name of the thing with that key, from an earlier answer. `without` is for when that was skipped, or is too long for a sentence. Names are the only thing that may be put into your sentences |
| `fields` | two or three names, for a question with several answers |
| `examples` | three to eight, of the kind you hope for. The first ones are shown, and the die uses them all when no kind of story is chosen. With `fields` that ask for different things, a list for each field: `[["…"], ["…"]]` |
| `ideas` | what the die gives: `place`, `trouble`, `person`, `group`, `goal`, `obstacle`, `setback`, `secret`, `clue`, `find` (a place to look), `step` (something that happens next), `doom` (the worst end), `finale`, `reward`, `turn`, `price`, `choice` or `after`. With `fields`, one for all or a list with one for each |

Six to eight questions is about right. Every one can be skipped, so the story has to hold without any of them.

## 3. Things

What the answers become, in the order they're drawn. The first scene here is where the story begins.

| Value | What it is |
|---|---|
| `key` | a short name of its own |
| `type` | `scene`, `hero`, `person`, `place`, `item`, `group`, `clue` or `handout` |
| `from` | the question whose answer it is. `clues.1` is the second field of `clues`; counting starts at 0 |
| `title` | what it's called when the answer is skipped, or is too long for a title. Players can see it, so don't say who the villain is |
| `as` | `"text"` when the answer should always be text under your own title |
| `adds` | more questions whose answers become text here |
| `secret` | a question whose answer only the game master may see |
| `chapter` | which of `chapters`, counting from 0. Leave it out for the first |
| `col`, `row` | where it is on the map. Keep a whole `col` or 1.2 `row` between things. Scenes need two rows between them, or a `col` |
| `holds`, `secretly` | who and what is named in a scene, openly or in its secret part |
| `leads` | the scenes this one leads to |
| `asks` | what is still to decide. Shown beside the text until something is written there |

For scenes the text is open, unless it comes from `secret`. For everyone and everything else only the name is: what comes after the first comma is a note, and longer text a secret.

A skipped scene is still made, with your title, as the way goes through it. A skipped person, place or clue isn't, and its question is asked again beside the scene that would have named it.

## 4. Check it

```
npm test -- --project starts
```

It's tried with every answer, with none and with a hundred rolled stories. If something doesn't hang together, such as a scene nothing leads to, it says what and where. Say in `src/methods.test.ts` how many questions your method has, beside the others.

## 5. Ideas for the die

They're in `packages/starts/src/tables`, one file for each kind of story. `lists` are words, and `ideas` say how they're put together: `"{name}, {a} {nature} {role}"` gives *Ingrid, a weary sailor*, and `{a}` becomes *a* or *an*.

Each list says which of the `credits` it's from. Use only what its maker lets others pass on, say who made it and under which licence, and put the words they ask for in `notice`. They're then shown on the credits page. A list without a licence is refused.

## 6. If you want to share it

- Describe the method in your own words, and don't use a brand's name for it. The shape of a story belongs to nobody, but a book's text and name belong to someone.
- Keep dark subjects out of the ideas. Someone will roll them in front of friends.
