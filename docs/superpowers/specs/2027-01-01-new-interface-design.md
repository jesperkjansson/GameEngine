# The new interface: things on a table

**Status:** waiting for approval. Built before [the map maker](2027-01-01-map-maker-design.md). Continues [the engine's design](2026-12-29-gamemaster-engine-design.md).

## Intent

Opening the engine should feel like sitting down at a table where a game is already laid out. Campaigns are books, scenes and people are cards, the character sheet is a real sheet, and the dice land beside it. Today it reads as a form: white pages, lines of text, empty groups, and the same page in nine colours.

![The first page](2027-01-01-new-interface/first-page.png)
![People and places](2027-01-01-new-interface/people-and-places.png)
![The story](2027-01-01-new-interface/story.png)
![A sheet and the dice](2027-01-01-new-interface/sheet-and-dice.png)
![On a phone](2027-01-01-new-interface/phones.png)

**Chosen by the project's owner, 1 January 2027**
- "Things on a table", for all four parts: the first page and new campaigns, people and places, story and board, sheets and dice.
- The Pixel look first, rich all the way through. The other looks get graphics that suit them afterwards.
- The art of Miracles & magicians is reused: portraits, items, rooms, landscapes and dice. Elias's peoples stay out.
- Things move where something happens, and not otherwise.
- The new interface comes before the map maker.

**It has failed if**
- it's slower to use than today's, or stutters on an ordinary phone,
- anything that can be done today can't be done, or takes more presses,
- a long scene is tiring to read,
- or there is decoration that isn't for anything. Every object on the table can be used.

**Not in this version:** materials for the other eight looks, pictures of one's own, points or medals, sharing with players, the map maker. The only sound is the dice.

## Approaches

1. **Ready-drawn pieces under an ordinary page. Chosen.** The wood, paper, books, tiles and tray are small pictures, stretched and repeated without blurring. Words, buttons and fields stay real ones on top. Only the dice are live: they are the 3D dice of Miracles & magicians, in a layer of their own.
2. Everything on one canvas, like a game. Most freedom, but writing, selecting text, screen readers and zoom would all have to be made again, and it costs the phone the most.
3. Colours and shadows in CSS alone. Lightest, but that is the flat look we're leaving.

What the first costs: each look that is to have materials needs its pieces drawn.

## What a person sees

### The first page
- The campaign they used last lies open: a picture of the scene they left, its name and summary, who is in it, **Go on**, and **Open the board**.
- Every other campaign is a book in its own look's colours, with its name and an emblem on the cover. Pressing one opens it. Its menu has change the emblem, save to a file, and delete (which asks first, as today).
- An empty place on the table is **New campaign**. Anyone with no campaigns sees the four ways to begin lying open on the table instead, each showing what it leads to.
- The dice can be picked up and rolled here, with no campaign.
- Many campaigns: the books go on in rows, the last used first. On a phone they are one row to swipe, and **All campaigns** opens the whole shelf.

### A new campaign
The easy start keeps its questions, ideas and order. Each question is a sheet of paper on the table, and answers become cards that are laid out beside it, so the story grows while they answer. At the end the cards are gathered into a book: they choose the look, the emblem and the rules, and it opens.

### Getting around
Four bookmarks: **Story**, **People and places**, **Rules**, **Look**. They hang from the top on a computer and stand at the bottom on a phone, where a thumb reaches. Roll, search, undo and the menu are at the top right, and stay in place.

### People and places
- One card each: picture, name, and one line that matters (a hero's first track, such as Health, or how many scenes they're in).
- Filters with a number each: everyone, heroes, people, places and so on. A kind with nobody in it isn't shown.
- **Add someone** asks for the kind, then the card is there with a picture that suits it. A die beside the picture gives another, and **Choose** opens all of them.
- Pressing a card picks it up: it becomes the large sheet with everything that's there today.

### The story
- The board fills the table. Each scene is a card with a picture, a name, a short summary and small round faces of who's in it. Red string goes where the players can go, with the words for when.
- A chapter is a cloth the cards lie on, with its name along the edge.
- Zoomed out, a card shows only its picture and name.
- An open scene is a tall sheet to the right. It can be made as wide as the table for writing, and the board is there again when it's closed.
- The list of chapters and scenes opens from the left when it's wanted. On a phone it's the first thing shown, with **Board** beside it.
- "What's next" and the ideas are a stack of notes in the corner, which can be opened or put away.

### Sheets and dice
- The sheet is laid out as the game's own: big numbers on tiles, tracks as pieces to press, clocks as clocks. It follows the rule set's own order and groups, so all rule sets, also home-made ones, get it.
- Pressing a tile rolls. The dice fall in the tray and the result is written on a note under it, in the game's own words. Modifiers are set on the note before the throw, for games that ask for them.
- The tray stays with the sheet, and holds the last rolls. On a phone it slides up from below and can be put away.
- Changing the sheet itself works as today, in the new materials.

### Rules and Look
Rule sets are booklets, and looks are small covers showing the look itself. The dice are chosen under Look.

## The dice

**The dice engine from Miracles & magicians is used as it is:** real 3D dice with weight, that knock into each other, its 34 materials from Ember to Wine, the dust they shed and the sound of the throw. It has been tried in the drawn tray, at the size of a computer and of a phone, and the pictures above show real throws. How smooth it is on an ordinary phone is measured in the first step.

- **The dice that are seen decide.** The number comes from the die that landed, and the result is worked out from it. Nothing is rolled in secret.
- On a sheet they fall in the tray. On the first page they roll across the whole table.
- Dice of different kinds in one throw can have different colours, such as Ironsworn's one black and two red.
- The result is written on the note when the last die has landed, and read out to screen readers.
- **What the engine lacks:** Fate's dice get their own faces on a six-sided die. Dice no table has, such as one with seven sides, are shown flat with their number, as today.
- At most twenty dice are thrown at once. In a larger roll, the rest are shown flat.
- Where 3D can't start, and for those who have chosen less movement, the dice are shown flat with a fair number, as Miracles & magicians does when 3D can't start.
- The sound can be turned off beside the tray. What's chosen is kept in the browser and not in the campaign.
- There is one set of dice for the whole visit, moved to where it's needed, as in Miracles & magicians. Starting several is what once stopped the dice from being drawn there.

## The pictures

| What | How many | From |
|---|---|---|
| People | about 400 portraits | Miracles & magicians |
| Things | 49 | Miracles & magicians |
| Places | about 30 rooms and landscapes | Miracles & magicians |
| Emblems for covers | about 60 | game-icons.net, CC BY 3.0, credited |

- **Left out:** Pinkies, Flautists, Dreamers, Wandering wood and Horse folk, the game's ready-made heroes, and any picture that shows them or a place only found in Elias's world. Names from his world are given plain ones.
- Before anything is released, the owner gets one sheet with every picture that goes in, to strike from.
- The pictures are credited as in Miracles & magicians.
- Each picture has words, such as *smith, forge, craft*. A new card's picture is the one whose words fit the name, and otherwise one of the right kind. It's a list of words, with no AI.
- A picture is kept in the campaign by its name, not as a file, so campaign files stay small.
- Campaigns from before open as they were. Their cards show the kind's emblem until a picture is chosen. Nothing is filled in for anyone.
- More can come from Sprite Fusion later, in the same way.

## The looks

- All nine looks get the new layout at once: books, cards, large sheet, tiles and tray.
- **Pixel** gets its materials now: wood, paper, leather and cloth, tiles, pieces, tray, string.
- The other eight are drawn with the lines and colours they have today, and get materials one at a time afterwards: folders and tabs for Case file, parchment for Old map, and so on.
- A look says which set of materials it has by name, from those built in. So a look from a stranger still can't carry pictures or addresses.
- The first page is always the Pixel table, with each book in its own look. New campaigns start in Pixel, where they start in Blank paper today.
- Reading text in Pixel changes to Pixelbasel, the text font of Miracles & magicians. In today's Pixelify Sans a 5 looks like an S. Titles keep Pixelify Sans.

## Movement

| When | What moves |
|---|---|
| A campaign is opened | its book opens into the page |
| A card is opened or put back | it's lifted and grows into the sheet, and returns |
| Someone or something is added | the card is laid on the table |
| A track is pressed | the piece is set in or taken out |
| A roll | the dice are thrown and land, then the note appears |
| A scene is tied to another | the string is drawn between them |

Nothing moves by itself. Each takes under 0.3 seconds, apart from the dice. With less movement chosen on the device, everything simply changes.

## Speed

- Sizes are whole: one drawn pixel is 2 screen points on phones, 3 on computers and 4 on very large screens. So the art is sharp and alike everywhere.
- The limits for script per page stay as they are: 200, 200, 240 and 480 KB. The picture chooser is fetched when it's first needed.
- The dice are about 570 KB, beside those limits. They're fetched when the page has settled and been quiet, or when a sheet is opened, never before the page can be used. A throw before they have come is shown flat.
- Pictures: at most 200 KB before a page can be used. Others come as they're scrolled to.
- On a processor four times slower than the test machine, no step over 100 ms when a card is opened, the board is moved or dice are thrown, with 300 scenes.
- Only movement that the browser can do without laying out the page again.
- **This is measured first.** A table with 60 cards and a 300-scene board is built and timed before the rest. If it misses, the materials are made simpler, not the limits.

## For everyone

Everything can be reached and done with the keyboard. Words on paper, wood and tiles keep the contrast they have today, and that is tested on the finished pictures. Nothing is said by colour or picture alone. Pages work from 320 points wide, and with text at twice the size.

## What is kept with a campaign

Three things are added, all of which can be missing: `picture` on a scene and on a person, place or thing, and `emblem` on the campaign. The format becomes version 3. Versions 1 and 2 open as they do today. An unknown picture is shown as the kind's emblem, and kept.

## How it's built

Each step works by itself, and its screens are shown before the next begins.

1. Measuring, and the materials for Pixel.
2. The pictures: choosing out, words, the sheet to strike from, the chooser.
3. The first page and the new campaign.
4. People and places.
5. The story, the board and the scene.
6. Sheets and dice.
7. Rules, Look and credits, and all nine looks in the new layout.

It goes live as a whole, when the owner says so.

## Tested by

- Everything today's tests do, in the new interface, on computer and phone.
- Opening campaigns of versions 1 and 2, and files with unknown pictures.
- What is written is always what the dice show, for each kind of die and each rule set's rolls, and the flat dice take over when 3D can't start.
- Each kind of die is thrown 1,000 times, to see that no side comes up more than it should.
- The speed limits above, in the same test that holds the sizes today.
- The whole of each page with a keyboard only, and with an automatic accessibility check, in all nine looks.
- Screens of each page in all nine looks, looked at one by one.

## Left to the builder

Exact sizes and colours of the pieces, how the pictures are packed, and the words on buttons, within what's said here.
