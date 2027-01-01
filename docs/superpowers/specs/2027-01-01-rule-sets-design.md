# Rule sets, character sheets and dice

**Status:** draft, waiting for approval. Continues [the engine's design](2026-12-29-gamemaster-engine-design.md).

## Intent

A game master chooses the rules their campaign uses, gives heroes and story people a sheet, and rolls from it. If a rule doesn't suit them they change it on the sheet itself. It should work alone at a desk while preparing, and at a real table with friends, before shared sessions exist.

**Chosen by the project's owner, 1 January 2027**
- Rules are made and changed on the character sheet itself.
- The first version has all five games, with simple sheets.
- Sheets can be filled in and rolled from, for story people and players' heroes.

**It has failed if**
- adding a sixth game needs a change to the engine,
- changing a rule needs someone who can program,
- or looking up a value and rolling takes longer than paper and dice.

**Not in this version:** moves and random tables, spell and monster lists, step-by-step character making, levelling up, initiative, shared rolls, players editing their own sheets.

## Approaches

1. **One description that both draws the sheet and holds the rules. Chosen.** Each thing on the sheet says what it is, what it's called and how it's worked out. It's the only one where editing the sheet *is* editing the rules.
2. Rules in one file and the sheet's look in another. More freedom in layout, but two things to keep in step, and editing on the sheet would only reach half of it.
3. Each game as its own program. The most exact sheets, but breaks "rule sets are files, not code", and no one could change them on the page.

What the first gives up: our sheets won't be copies of each game's printed sheet. They follow the campaign's style, as everything else does.

## What a person sees

**Rules, a new tab beside Style.** One card for each game, with a line about it, its licence and credit. Choose one, start from an empty sheet, or open someone's file. A campaign without rules works as it does today.

**Heroes, a new group first under People and places,** for the players' characters. Any hero, person, item or group can be given a sheet. A game can have several kinds: Blades has one for a character and one for the crew.

**On someone's page, their sheet:**

    Ingrid Moe                                       [x]
    Keeper of the light

    SHEET  Character                [Change the sheet]
    ------------------------------------------------
    Edge 1   Heart 3   Iron 2   Shadow 1   Wits 2
    Health  # # # # .     Momentum  - +2 +
    Vows
      Light the lamp again          dangerous  ## . .
      + Add
                                        [Roll: Heart]

**A roll** first asks only what the game needs (a bonus, advantage, which stat), then shows each die, the sum and what it means in words: "Strong hit. 8 beats 3 and 6." Result and way there are both readable by screen readers. The latest rolls stay in a list until the page is closed.

**Change the sheet** turns the sheet into something to edit, in place:

    STRENGTH  [ 14 ]  ...     Name      [ Bonus        ]
    Bonus       +2    ...     What      ( Worked out v )
    + Add to this part        Formula   [ (Strength - 10) / 2, down ]
                              For Ingrid that is  +2

- Every part has a menu: name, what it holds, size, move, remove. All of it works by keyboard.
- A formula uses the names on the sheet. Names are suggested while typing, and the answer for this character is shown at once. A mistake is explained in words: "There is nothing called Strenght. Did you mean Strength?"
- It says plainly that the change reaches every sheet of that kind in this campaign. One undo takes it back, as for everything else.
- "Save these rules to a file" gives them to someone else, or to another campaign.

## What a rule set is made of

One file: name, version, licence, credits, and one or more sheets. A sheet has sections; a section has parts:

| Part | For example |
|---|---|
| Number, with an optional least, most and word for each value | Strength 14; Fate's "Good (+3)" |
| Text, short or long | an aspect, a background |
| Choice, one or several | not trained / trained / expert; conditions |
| Track: boxes or a plus and minus | health, stress, momentum |
| Clock | Blades |
| Worked out, from a formula | D&D's modifiers |
| List, whose rows are made of the parts above | stunts, vows, attacks |
| Roll | dice, what to ask first, and what the result means |

**Formulas** have numbers, the names on the sheet, `+ - * /`, comparisons, if, and a fixed set of functions (least, most, round up and down, highest, lowest, sum, count). There are no loops and nothing can be defined in them, so a stranger's rules always finish and can never run code. A formula that leads back to itself is refused, with the names it goes through.

**Rolls** name their dice and then say, in order, which result counts. That one shape covers all five:

| Game | Dice | Read as |
|---|---|---|
| Fate | four Fate dice + skill | the ladder's word, and against a difficulty if one is given |
| Ironsworn | one d6 + stat + bonus, at most 10, against two d10 | beats both, one or none; both d10 alike is a match |
| Blades | as many d6 as the rating; at none, two and keep the lowest | the highest: 6, 4–5, 1–3; two sixes are a critical |
| Fifth edition | d20 + bonus; with advantage two, keep the best | against a difficulty if one is given; a natural 20 or 1 is pointed out |
| Empty | any dice + any number | the sum |

What a person decides after the roll, such as spending a Fate point or burning momentum, is done by hand in this version.

## The sheets

| Rule set | On the sheet |
|---|---|
| Empty | a name and nothing else |
| Fate Condensed | aspects, skills on the ladder, stunts, refresh and fate points, stress, consequences |
| Ironsworn, and Starforged | the five stats, momentum, health, spirit, supply, debilities or impacts, vows and progress, assets as text |
| Blades in the Dark | character: action ratings, attributes, stress and trauma, harm, armour, load, coin, experience. Crew: tier, hold, reputation, heat, wanted level, cohorts |
| Fifth edition | abilities and modifiers, saving throws, skills, proficiency by level, armour class, hit points, death saves, attacks, conditions, features and equipment as text |

Exact names, numbers and credit lines are copied from each game's official free text when it's built, not from memory.

## Rights

| Rule set | Source and licence | To keep in mind |
|---|---|---|
| Fate | official download, CC-BY 3.0 | The official dice font isn't included in the licence. We draw our own plus and minus. |
| Ironsworn, Starforged | SRD; Reference Guide. CC-BY 4.0 | The full rulebooks are non-commercial: nothing is taken from them. Must not look official. |
| Blades in the Dark | SRD, CC-BY | The Forged in the Dark logo has terms of its own: we don't use it. |
| Fifth edition | Wizards' SRD 5.2.1, CC-BY 4.0 | The licence covers the text, not the trademark. We call it "Fifth edition (SRD 5.2.1)", not D&D. The well-known ready-made data is under the older OGL: not used. |

Each game's own credit text is in its file, and shown on its card and on the credits page. A rule set without a licence and credit is refused, as for styles.

## Decisions made here, easy to change before building

- **A campaign carries its own copy of its rules.** A file then works on any computer, changes stay in that campaign, and a later version of the engine never alters a game that's under way.
- **Changing rule set loses nothing.** Each rule set's values are kept apart, and are there again if you change back.
- **Players' version of a campaign:** heroes' sheets are included. Everyone else's are left out.
- **Old campaigns open as before.** The file format gets a new version. An older copy of the engine says the file is newer, which it already knows how to do.
- **Ironsworn and Starforged** are two rule sets, since their sheets differ.
- **Fate Condensed** rather than Core: the same game, newer and shorter.

## Quality

- Each rule set is tested with known characters, and every result of every roll with fixed dice.
- Dice are drawn fairly, from the browser's own source of secure random numbers.
- Limits on a stranger's file: size, number of parts, dice and formula length. Broken files get a plain message and change nothing.
- A rule set is loaded only when it's used, so the list of campaigns gets no heavier.
- Everything works by keyboard, on a phone at 320 px, and in both styles.
- The proof of "any game": a small sixth game is made by following the written guide, entirely on the page, without touching the engine.

## Order of work

1. The format, formulas and dice, without screens.
2. Sheets you can fill in, the Rules tab, Heroes, and Fate.
3. Rolls.
4. Ironsworn and Starforged, Blades, Fifth edition.
5. Changing the sheet, the empty rule set, files, and the guide.

The campaign can be used after each step. It goes live when all five are done and reviewed, or earlier if you ask for it.
