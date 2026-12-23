# Writing a quest

A quest is one YAML file. Put it in its own folder when it owns items, mobs or rooms:

    quests/errands/wheel/quest.yaml
    quests/errands/wheel/items/hoop.yaml

Ids are short. `garrick`, `hoop` and `wheel` mean this pack's Garrick, hoop and wheel. Abilities and classes are the core pack's names (`bash`, `fighter`). The engine reads every file at boot. If a quest names something that does not exist, or uses a key the engine does not know, the village does not start and the message names the file.

After any edit, restage, boot, and run the two routes in `tests/playthrough`.

## A whole quest

```yaml
id: wheel
name: A Crooked Nail
type: side                  # shown in QUESTS. main, side, trade, lesson, festival, anything.
giver: garrick              # optional. Whoever says the offer lines.
abandonable: true           # default true. Chapters of the main line never are.
repeatable: false           # default false.
choice: apprenticeship      # optional. Makes this quest one option of a pick-one choice.

offer:                      # how the quest starts. Leave it out for chapters and for
  say: work                 #   quests another quest hands out.
  enter: yard               # or: starts when the player walks into a room
  tell: "'Mill cart threw a wheel.'"        # said when it starts
  after: "'That's enough work.'"            # said when the player asks again, once done

prereqs:
  level: { combat: 5 }
  quests_completed: [wheel]
  if: { class: villager }                   # any checks
  refuse: "Finish Garrick's work first."    # said when the player asks too early

on_accept:                  # effects, run once when the quest starts
  - give_item: sack
  - tell: You hoist the barley onto your shoulder.

stages:
  - id: errand
    description: West three times to the watermill.
    hint: SAY WHEEL to the miller.
    tell: Said once, when this stage begins.
    objectives:
      - id: hoop
        type: respond
        npc: miller
        say: wheel
        if: { lacks_item: hoop }
        do:
          - give_item: hoop
          - tell: You pack the hoop.
        description: SAY WHEEL to the miller.
      - id: home
        type: deliver
        npc: garrick
        target: hoop
        description: GIVE HOOP TO GARRICK

rewards:
  tell: "'Good. Take the sword.'"
  gold: 5
  items: [sword]
  xp: { combat: 105 }       # or just a number
  abilities: { kick: 65 }   # or a list of ids
  class: fighter
  do: []                    # any other effects
```

All objectives of a stage can be done in any order. The next stage starts when they are all done. The quest completes after the last stage, and a quest with no stages completes the moment it is accepted.

## Objective types

| type | Done when | Keys |
|------|-----------|------|
| `respond` | the player says a word to an NPC | `npc`, `say`, optional `if`, `do` |
| `act` | the player types a verb in a room | `verb`, `room`, optional `if`, `do` |
| `deliver` | the player gives an item to an NPC | `npc`, `target` |
| `collect` | the player picks up or loots an item | `target`, `count` |
| `kill` | the player kills a mob | `target`, `count` |
| `visit` | the player enters a room | `target` |
| `use` | the player uses an ability | `ability`, optional `on` (a mob) |
| `drill` | the player wins a drill against a partner | `npc` |
| `check` | the checks in `if` are all true | `if` |
| `milestone` | a script calls `tapestry.quests.recordMilestone` | none |

A `respond` or `act` with a `do` runs its effects each time its `if` passes, so always pair `give_item` with `if: { lacks_item: ... }`. An `act` verb becomes a real command. Typed anywhere else it says "Nothing happens."

A `check` objective is how one quest watches another: `if: { quest: { archery: done } }`. Prefer it to a milestone. A milestone is for a game only script can judge, like SHOOT.

## Checks

Used in `if:`. Every check in a block must pass.

| Check | Example |
|-------|---------|
| `class`, `class_not` | `class: fighter` or `class: [fighter, hunter]` |
| `level` | `level: 5` or `level: { combat: 5 }` |
| `has_ability`, `lacks_ability` | `has_ability: bash` |
| `has_item`, `lacks_item` | `lacks_item: hoop` |
| `quest` | `quest: { wheel: done }`. States: `open`, `active`, `done` |
| `choice` | `choice: { apprenticeship: taken }`. `taken` is true once an option is accepted, `done` once it is finished |

## Effects

Used in `on_accept`, in an objective's `do`, and in `rewards.do`.

| Effect | Example |
|--------|---------|
| `give_item` | `give_item: hoop` |
| `xp` | `xp: 100` or `xp: { combat: 100 }` |
| `gold` | `gold: 5` |
| `learn` | `learn: { bash: 72 }` or `learn: { bash: { proficiency: 72, cap: 90 } }`. Never lowers a skill. |
| `class`, `race` | `class: fighter` |
| `tell` | `tell: One line.` or a list of lines |
| `offer` | `offer: kick`. Starts another quest. |

When the player starts something (an accept, a `respond`, an `act`) and an item will not fit in the pack, nothing happens and the player is told to make room. Rewards never fail: an item that will not fit lands on the floor.

## Choices

A choice is a file of its own. Quests join it with `choice: <id>`. Accepting one option closes the rest.

```yaml
kind: choice
id: apprenticeship
pick: one
taken: "You've already taken an apprenticeship."
```

## The main line

One file lists the chapters in order. The first is handed to every new character. Each next one is handed over when the chapter before it is done. A chapter may lean on side quests through `check` objectives. A side quest never names a chapter.

```yaml
kind: line
id: main
chapters: [first-dance]
```

## When the vocabulary runs out

Add a word from script, then use it in quest files like any other.

```js
tapestry.quests.registerCheck("festival_night", (entityId, argument, pack) => true);
tapestry.quests.registerEffect("light_lantern", (entityId, argument, pack) => { /* ... */ });
```

`tapestry.quests.getStatus(entityId, questId)` returns `locked`, `open`, `active`, `done` or `closed`. `tapestry.quests.getChoice(entityId, choiceId)` returns every option with its status. TRADECRAFT in `scripts/classes.js` is built on it.

If a story beat needs more than a new word, write down what it needed. That is a gap in the quest system worth knowing about.
