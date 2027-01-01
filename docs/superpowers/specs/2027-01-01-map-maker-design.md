# The map maker

**Status:** approved 1 January 2027. Built after the rule sets. Continues [the engine's design](2026-12-29-gamemaster-engine-design.md).

## Intent

A game master presses once and has a map of a world, a town or a dungeon, made for fantasy games. They change what they like, tie it to their story, and uncover it for the players while they play. The map belongs to the campaign: its places are pins, and it's drawn in the campaign's look.

**Chosen by the project's owner, 1 January 2027**
- One tool for worlds, towns and dungeons.
- A map begins as a drawn one, made by generators for fantasy role-playing games. Nothing is made by AI.
- Maps are drawn in layers, without WebGL.
- Only the built-in generators: maps from other programs aren't opened.
- The players' map begins covered, and is uncovered as they go.
- It's built after the rule sets.

**It has failed if**
- a new map takes more than three presses,
- something changed by hand is lost when the map is made again,
- players can find out what is under the cover,
- or moving around a map isn't smooth on an ordinary phone.

**Not in this version:** heroes and monsters that move on the map (they come with shared sessions), players seeing it on their own devices, opening maps or pictures from other programs, 3D, weather and trade, maps of space.

## Approaches

1. **Layers of shapes, painted once. Chosen.** A map is saved as what it is: a coast, a wood, a wall, a street. The ground is painted to a picture in pieces, and only the pieces that change are painted again. Pins and whatever is being moved lie on top.
2. Squares. Quickest to build and right for dungeons, but coasts and old towns look blocky. We keep the best of it: dungeons snap to squares.
3. Every tree and hill as an object of its own on the page. Simple and sharp, but slow with thousands of them.

What the first costs: the most work, and each look has to say how it draws hills, woods and walls.

## What a person sees

**Maps, a new tab.** Every map in the campaign as a small picture, and **New map**.

**New map** asks one thing, and then the map is there:

    What is it a map of?
      [ A world or region ]   [ A town or village ]   [ A dungeon or cave ]

    +-------------------------------------------+   Coast    (island v)
    |   ~~~~   __/\_/\__        ~~~~            |   Mountains  few --o-- many
    |  ~~   __/  /\  /\  \___      ~~           |   Woods      few ---o- many
    |  ~   |   ^^^  woods     \     ~           |   Towns      few -o--- many
    |  ~   o Saltholm - - - o  |    ~           |
    |  ~~   \__  river~~~~~___/    ~~           |   [Another one]
    |    ~~~~  \_____________/  ~~~~            |   [Use this map]
    +-------------------------------------------+

Each kind has a few choices of its own, already set to something good:

| Kind | Choices |
|---|---|
| World or region | island, coast or inland; mountains, woods, towns |
| Town or village | from a few houses to a city; by a river or the sea; with a wall or without |
| Dungeon or cave | built or natural; size; many dead ends or few |

**Another one** makes a new map with the same choices. Back brings the last one back.

**Names** come from the story first. Places that already exist are offered for the towns, and a new name becomes a place in the story only if you say so. Other names come from the same idea tables as the easy start, by dice, with their credit.

**Changing it.** Five tools, the same for every kind, and each shows only what fits the map:

| Tool | World | Town | Dungeon |
|---|---|---|---|
| **Ground** | land, sea, hills, woods, marsh | water, field, square | floor, water, chasm |
| **Lines** | river, road, border | street, wall, river | wall, door, stairs |
| **Areas** | a region with a name | a quarter | a room or cave |
| **Things** | tree, mountain, ruin, tower | house, temple, well, gate | table, altar, chest, pillar |
| **Pins** | a place, a scene, another map, or just a note | the same | the same |

- Anything can be picked, moved, turned, renamed and removed. One undo for each step.
- **Make again** is for the whole map or an area you've marked. What you've changed by hand stays, and the map says so before it begins.
- In dungeons walls and rooms follow the squares. It can be turned off.

**Maps inside maps.** A pin can open another map: the world's Saltholm opens the town, and the inn's cellar opens the dungeon. On a town's pin that has no map, **Make a map of this** is one press.

**From the story.** A place's page shows where it is on a map, and the scene page has a small picture of the map its place is on. Both open it. Removing a place from the story leaves the pin as a plain name.

**While you play: uncovering.**

    YOUR SCREEN                            THE PLAYERS' SCREEN
    +---------------------------+          +---------------------------+
    |  hall  |  guard  | vault  |          |  hall  |                  |
    |   *    D  (faint)| (faint)|          |   *    D                  |
    +--------+---------+--------+          +--------+                  |
      Press a room to uncover it             nothing here says there is more

- **Show to players** opens a second window for a television, a projector, or a screen shared in a video call. It has the map and nothing else. What you uncover shows there at once. It works without a connection, as both windows are on your computer.
- In dungeons and towns, a press uncovers a room or a quarter. In the open you uncover with a round brush. Both can be covered again.
- A pin or a line marked **Only I can see this** never shows, uncovered or not.
- You choose what part the players look at. Your own moving around doesn't move their picture, unless you want it to.
- How much is uncovered is saved with the map. **Cover it all** begins again with another group.

**A picture to keep.** Save the map as a picture, all of it or as the players see it, with or without squares. Or print it.

## The generators

Each makes the same map from the same number, so a map can be made again exactly. None draws anything itself: they give shapes, which then are changed and drawn like everything else.

| Map | Built from | Licence |
|---|---|---|
| World and region | Martin O'Leary's *Generating fantasy maps* for land, rivers and towns; parts of Azgaar's Fantasy Map Generator for woods, roads and borders | MIT, both |
| Dungeon | rot.js by Ondrej Zara: rooms, doors and corridors | BSD, three conditions |
| Cave | rot.js | the same |
| Town and village | our own, on the same base of uneven cells as the world map | none needed |
| The base | d3-delaunay and simplex-noise | ISC, MIT |

All are named on the credits page with the notices they ask for. We take the parts that make the map, not their programs: theirs are tied to their own screens, and some use WebGL.

**Why towns are our own.** I read the licences of the town generators I found on 1 January 2027. Watabou's own code and one rebuilt from it in TypeScript are GPL, and a newer one is AGPL: using them would put those conditions on the whole engine, which is now free of any. The others have no licence file, or can't show that they aren't built on Watabou's. So ours is made from the general idea (uneven quarters, a wall around them, streets between, plots along the streets) without reading that code.

**Symbols** for trees, hills, houses and furniture are drawn for the engine, as simple lines each look can colour. Free sets, such as Kenney's Cartography Pack, listed as CC0, may be used instead where they fit, once the licence has been read at its source.

## How each look draws a map

The same map in another look is the same map, drawn differently. A look's file gets a small new part for this. A look without it, such as one someone has made, draws a good plain map from its own colours.

| Look | Maps |
|---|---|
| Blank paper | thin pencil lines, no colour |
| Pixel | small stamps on a pixel grid |
| Old map | inked hills, hatched coasts |
| Star chart | light lines on dark |
| Case file | a printed town plan with typed names |
| Vigil | dark land, pale edges |
| Blueprint | white lines, squares and measures |
| Terminal | signs in one colour |
| Picture book | soft filled shapes |

## Decisions made here, easy to change before building

- **Maps are kept beside the campaign in the browser, and inside it in its file.** Writing a scene then never has to save every map again, and a campaign is still one file to move or share.
- **The players' window gets only what is uncovered.** What's covered isn't hidden there; it was never sent. The players' version of a campaign file works the same way.
- **At most 200 maps in a campaign and 20,000 shapes on a map.** A stranger's file beyond that gets a plain message.
- **Every map has a list** of its pins, areas and things. It's another way to everything on the map, for keyboards, screen readers and small phones.
- **On phones** you can look, uncover, place pins and make new maps. The drawing tools are there too, but larger screens are better for them.
- **The easy start doesn't make a map by itself.** It can come later as a suggestion under What's next.

## Quality

- A new map in under 1 second on an ordinary computer, and 3 seconds on a slow phone, without the page stopping.
- Moving and zooming a full map at 390 px on a processor four times slower: 95 of 100 frames within 20 ms.
- A large map takes at most 500 KB in the file. The story pages get no heavier: the map maker is loaded when it's opened.
- Each generator is run a thousand times in the tests: every town can be reached by road or water, every room from the entrance, no river runs uphill, nothing lies outside the map.
- A test looks through everything sent to the players' window for the names of what is covered.
- Everything by keyboard, at 320 px, in all nine looks, and without movement for those who have asked for that.
- It has to be worth looking at: maps of each kind in several looks are shown to the project's owner before the editing tools are built.

## Order of work

1. What a map is, how it's drawn in layers, and the speed of that, measured before anything else is built on it.
2. World maps, in all looks. Shown to you.
3. Dungeons and caves, then towns. Shown to you.
4. The Maps tab, pins, maps inside maps, and the ties to the story.
5. Changing the map.
6. Uncovering and the players' window.
7. Pictures, files, credits, and a guide to making a generator.

It can go live after step 4, and again after step 6, or all at once.
