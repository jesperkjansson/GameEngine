# Making rules

Rules are a sheet, and the dice you roll from it. You make them in the app, on the sheet itself, and don't need to write any code. Two things decide the rest: what a hero has, and what a roll means.

Here is a whole small game, *Low Tide*, from nothing to a file you can give away. It takes a few minutes.

## 1. A game in ten steps

1. Open a campaign and go to **Rules**. Choose **Empty sheet**, then **Add a hero**. Give the hero a name.
2. Press **Change the sheet**. In the first line, where it says *No heading*, write `Strengths`.
3. Press **Add to Strengths** and choose **A number**. Call it `Hands`. Write `0` under **Least** and `3` under **Most**.
4. Do the same once more, and call it `Wits`.
5. Press **Add to Strengths** and choose **A track of boxes**. Call it `Breath`. Under **How many** write `4 + Hands`, and under **To start with** `4`. Whoever has strong hands can hold out longer.
6. Press **Add to Strengths** and choose **A roll of dice**. Call it `Try it`. Under **Can be rolled with**, tick *Hands* and *Wits*.
7. Under **How many dice** write `It + 1`. *It* is what you roll with, so two in Hands is three dice. Under **Total** write `highest(Dice)`.
8. Add three results. The first that's true is the one you get, so the order matters:

   | Name | When | Is it good? |
   |---|---|---|
   | You do it | `Total = 6` | Good |
   | You do it, and it costs you | `Total >= 4` | Mixed |
   | The tide takes it | `1` | Bad |

   `1` is always true, so the last one is what's left when nothing else is.
9. *Roll dice* came with the empty sheet. Press the three dots beside it and choose **Remove**. Then press **Done**.
10. Press the die beside *Hands*. That's the game.

To give it to someone, go to **Rules** and press **Save these rules to a file**. Say what the game is called, who made it and what others may do with it. They open it with **Open someone's rules**.

You can change a game that comes with the engine in the same way. What you change is your campaign's own copy: other campaigns keep theirs, and undo takes back any change.

## 2. What a sheet can have

| What it holds | Good for | To know |
|---|---|---|
| A number | strength, skill, coins | can have a least and a most, show +2 and −2, and have names for some numbers ("3 is Good") |
| Text | a name, a story | one line or many |
| A choice | a class, conditions | one or several. In a formula the first counts as 0, the next as 1 |
| A track of boxes | health, stress, progress | how many can be a formula. A box can take several ticks to fill. It can also be a number on a line, below nothing too |
| A clock | a danger that grows | 1 to 24 parts |
| Worked out | bonuses, limits | a formula. Nobody writes in it |
| A list | gear, vows, attacks | lines that are added while you play. You decide what each line has |
| A roll of dice | | see below |

A game can have several kinds of sheet, such as one for a character and one for their ship.

## 3. Formulas

Write the names on the sheet, numbers, and `+ - * /`. Names are offered as you write. Under the formula you see what it comes to for the one whose sheet it is. If something is wrong it says what, and the last formula that worked stays until it's right.

| Write | And it's |
|---|---|
| `least(Hands, Wits)`, `most(Hands, Wits)` | the smaller, the larger |
| `up(Hands / 2)`, `down(Hands / 2)` | rounded up, rounded down |
| `if(Hands > 2, 1, 0)` | 1 when Hands is more than 2, otherwise 0 |
| `Hands = 3`, `<>`, `<`, `<=`, `>`, `>=` | 1 when it's so, otherwise 0. `<>` is "not the same as" |
| `and`, `or`, `not` | both, either, the opposite |
| `sum(Gear: Weight)` | every line of a list added together |
| `count(Conditions)` | how many are ticked, or how many lines a list has |
| `highest(Dice)`, `lowest(Dice)`, `sum(Dice)` | of the dice |
| `count(Dice, 6)` | how many dice show a 6 |
| `given(Difficulty)` | whether a question before the roll was answered |

A formula can only count. It can't lead back to itself, and it can't do anything to a computer, so rules from a stranger are safe to open.

## 4. Rolls

A roll has up to five things. Only the dice are needed.

- **Can be rolled with.** Each gets a die to press on the sheet. In the roll's formulas it's called `It`.
- **Asked before the roll**, such as a difficulty or advantage. A question without a number to start with may be left empty.
- **Dice.** How many, of which kind, and if only some count: **Keep only** `1` is the highest, `-1` the lowest.
- **Total.** Left empty, there is no sum.
- **What it means**, and what's **also said** if it's true, such as "a natural 20".

Some well-known ones:

| Roll | How many | Kind | Keep only | Total |
|---|---|---|---|---|
| a twenty-sided die and a bonus | `1` | d20 | | `sum(Dice) + It` |
| the same with advantage | `2` | d20 | `1` | `sum(Dice) + It` |
| as many dice as you have, the best counts | `It` | d6 | `1` | `highest(Dice)` |
| count the successes | `It` | d10 | | `count(Dice, 8) + count(Dice, 9) + count(Dice, 10)` |
| four Fate dice | `4` | Fate dice | | `sum(Dice) + It` |

A roll never changes the sheet. Mark what it cost yourself.

## 5. Whose rules are they?

Nobody owns a way of rolling dice, but the words in a book belong to whoever wrote them, and so does a game's name. Before you share rules made from someone else's game:

- Look for its licence. Many games have an "SRD" or an "open licence" you can read on the maker's page.
- Take only what the licence covers, and use the words of thanks it asks for.
- Don't make it look official.

The file keeps the names of everyone whose work it's made from. If there's no licence, play it at your own table and don't pass it on.

## 6. The file

It's a text file you can read. Parts are found by their `id`, so names can change freely, and formulas in the file say `{hands}` instead of Hands.

```json
{
  "format": "gme-rules",
  "version": 1,
  "id": "low-tide",
  "name": "Low Tide",
  "about": "For people who live by the sea.",
  "licence": "CC BY 4.0",
  "credits": [{ "what": "The sheets and the rolls", "author": "Ada", "source": "https://example.com", "licence": "CC BY 4.0" }],
  "sheets": [
    {
      "id": "character",
      "name": "Character",
      "sections": [
        {
          "id": "strengths",
          "title": "Strengths",
          "parts": [
            { "id": "hands", "name": "Hands", "type": "number", "least": 0, "most": "3", "start": 0 },
            { "id": "breath", "name": "Breath", "type": "track", "most": "4 + {hands}", "start": 4 }
          ]
        }
      ]
    }
  ]
}
```

A few things can only be done in the file: `about`, and lines a list starts with (`"start": [{ "what": "Rope" }]`). A file may have 8 kinds of sheet, 20 headings and 200 parts on each, and be at most 1 MB. All of it is described in `packages/rules/src/format.ts`.

## 7. To have it come with the engine

Put the file in `packages/rules/src/sets`, and add it to `FILES` and `SETS` in `packages/rules/src/sets.ts`, and to `packages/rules/src/credits.ts`. It needs a licence that lets anyone use it, also to earn money, and the `notice` its maker asks for, word for word. Then:

```
npm run test -w packages/rules
```

This checks that the file is whole, that every formula works, and that every result can come up.
