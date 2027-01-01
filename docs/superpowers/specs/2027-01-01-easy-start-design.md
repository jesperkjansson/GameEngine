# The easy start

**Status:** draft, waiting for approval. Built before the [rule sets](2027-01-01-rule-sets-design.md). Continues [the engine's design](2026-12-29-gamemaster-engine-design.md).

## Intent

Someone who has never run a game should have a story they can play within ten minutes, without meeting an empty page. They choose a well-tried way of building a story, answer a few short questions, and the answers become linked scenes, people and places. After that, the engine keeps pointing out the next useful thing to add.

**Chosen by the project's owner, 1 January 2027**
- A few questions, one at a time, each with examples and a Skip.
- Four methods: one evening's adventure, a villain with a plan, a mystery, three acts.
- As much as possible is done for you, **with no AI**: with random tables and plain rules.
- This comes before the rule sets.

**It has failed if**
- it feels like a form,
- the story stops feeling like your own,
- or an experienced game master has to click past it.

**Not in this version:** hero and rules questions (they come with the rule sets), finished adventures to start from, making your own method on the page, AI.

## Approaches

1. **Methods as data, played by one set of screens. Chosen.** A method is a file: its questions, where ideas come from, and what each answer becomes. New methods and translations need no code, as with styles and rule sets.
2. Ready-made campaigns with gaps to fill in. Simple to build, but the questions can't follow from the answers, and every example has to be a whole story.
3. A chat that asks questions. Friendly, but without AI it can't understand the replies, and it would pretend to.

## What a person sees

**1. New campaign** offers the four methods, each with one line and about how long it takes, and **Start empty**, which works as it does today. It's always there and never more than one press away.

**2. What kind of world?** Fantasy, space, or our own. This only decides which ideas the dice give. It can be skipped.

**3. The questions.**

    A MYSTERY                                       3 of 7
    ------------------------------------------------------
    Who wants it kept hidden?
    [ Ingrid, who keeps the lighthouse              ] (die)

    For example: someone everyone trusts / someone who
    is protecting another

                 [ Back ]  [ Skip ]  [ Next ]
    ------------------------------------------------------
    YOUR STORY SO FAR
    Place    Saltholm
    Scene    The light goes out
    Person   Ingrid, who keeps the lighthouse

- **The die** fills the field with an idea from the tables. Press again for another. What you wrote yourself is never replaced without a way back.
- **Your story so far** grows with every answer, so it's clear what the questions are for. On a phone it's one line that can be opened.
- **Surprise me** on the first question answers everything by dice and goes straight to the finished story.
- Closing halfway keeps the answers. Next time it offers to carry on.

**4. Your story.** The ordinary story page, with everything in place, and short prompts where something is still open:

    SCENE 2   Asking around in Saltholm
    | Who do they meet first, and what does that person want?
    (your text starts here)

A prompt isn't part of your text. It goes away when you write or dismiss it, and never reaches the players' version.

**5. What's next,** a small box beside the story, for every campaign and not only guided ones. It shows at most three things, found by plain rules:

- "Ingrid is in two scenes but nothing says what they want."
- "Nothing leads to The old cellar."
- "The clue The burnt letter can't be found in any scene."
- "You wrote Saltholm three times. Is it a place?" **[Place] [Person] [No]**

One press does it or takes you there. Each can be dismissed for good, and the box can be turned off.

## The four methods

Each question's answer becomes the thing in the right-hand column. Everything can be skipped.

**One evening's adventure**, 6 questions, for one session

| Question | Becomes |
|---|---|
| Where does it happen? | place |
| What has gone wrong there? | scene 1, the way in |
| Who asks for help? | person, in scene 1 |
| What stands in the way first? | scene 2, a challenge |
| What makes it worse? | scene 3, a setback |
| What is at the end, and what do they win? | scene 4, the big moment, and scene 5, afterwards |

**A villain with a plan**, 7 questions, for a few sessions

| Question | Becomes |
|---|---|
| Who wants something they shouldn't have? | person, with a secret |
| What do they want, and why do they think they're right? | the same person |
| Who helps them? | group |
| What is the first sign? | scene 1 |
| What happens next if no one stops them? | scene 2, and again for scene 3 |
| How does it end if they win? | the last scene, as a secret |
| Who could stop them, but doesn't dare? | person |

**A mystery**, 7 questions, for one to three sessions

| Question | Becomes |
|---|---|
| Where does it happen? | place |
| What do people notice first? | scene 1 |
| Who wants it kept hidden? | person, with a secret |
| What really happened? | secret in the last scene |
| What three things point there? | three clues |
| Where can each be found? | three scenes, each with two of the clues, so that missing one never stops the story |
| Who is wrongly suspected? | person |

**Three acts**, 8 questions, for a longer campaign

| Question | Becomes |
|---|---|
| What is the world like before it starts? | place, chapter 1 |
| What changes everything? | scene, chapter 1 |
| Why can't they turn back? | scene, end of chapter 1 |
| Who is against them? | person or group |
| What do they win on the way, and what does it cost? | two scenes, chapter 2 |
| When does all seem lost? | scene, end of chapter 2 |
| What must they finally choose? | scene, chapter 3 |
| What is different afterwards? | scene, chapter 3 |

## How it's done for you

- **Your words stay yours.** An answer is used exactly as written: as a title when it's short, otherwise as the first lines under a short title of the method's own. Answers are never glued into ready-made sentences, which soon sounds wrong.
- **Links make themselves.** Scenes are joined in the method's order. People and places are linked where they belong.
- **Names.** Text before the first comma becomes the name: "Ingrid, who keeps the lighthouse" gives the person *Ingrid* with the rest as a note. It shows at once in the story so far, and can be changed there.
- **Spotting names you've written** looks for capitalised words that come back. It asks and never decides, and is made for English.
- Building the story is one change, so one undo takes it all away.

## Where the ideas come from

| World | Tables | Licence |
|---|---|---|
| Fantasy | The Lazy GM's Resource Document by Michael E. Shea (starting places, threats, secrets, quests, names); Ironsworn's oracles by Shawn Tomkin | CC-BY 4.0 |
| Space | Starforged's oracles, only the parts marked CC-BY | CC-BY 4.0 |
| Our own | short lists written for this project | the project's own |

- The Lazy GM document also holds parts of D&D's older free rules. Entries that name its creatures are left out, which also keeps us to one credit for each source.
- The methods are old, common shapes. We describe them in our own words and name no one's brand.
- Sources are credited on the credits page, and a small "from" line shows under a rolled idea. A table without licence and credit is refused, as for styles.
- Dark subjects are left out of the tables by default, since a stranger may roll them in front of friends.

## Decisions made here, easy to change before building

- **The start is for new campaigns.** In an existing one, "What's next" does the helping.
- **Later the rules join in:** when rule sets arrive, two questions are added at the end: which game, and who are the heroes.
- **English first,** with all questions in files ready to translate.

## Quality

- Every method is tested from first question to finished story, with every answer given, every one skipped, and by dice alone. All three must give a story that holds together.
- Works by keyboard, by screen reader, at 320 px, in both styles, and offline once opened.
- Questions and tables load only when a new campaign is started.
- Tried for real: from the front page to a playable story in under ten minutes, and under one minute with Surprise me.

## Order of work

1. Methods and tables as data, and building a campaign from answers. No screens.
2. The questions, the die, the story so far, Surprise me.
3. Prompts in scenes, and What's next.
4. Credits, a guide for writing your own method, final review.
