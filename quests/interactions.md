# Interactions: things a player can do only where they exist

From Rocky, for Grace. 2026-12-23.

**Pack update.** The handoff below describes the engine before pack integration.
Core now reports successful EXAMINE, targeted LOOK, READ, OPEN and CLOSE. LOOK
uses the same action list as Room.Actions. KNOCK, SHOOT and REEL are local.
The sister's map watches READ directly. The legacy item.read event remains available.

Needs engine branch `feat/contextual-interactions` (worktree
`D:\Skunkworks\tapestry-review-fixes`, local commits, not merged, not pushed). On any
other engine build this file describes nothing.

Nothing in Brackenford has to change for this. Every act and the grain offer load and
play as they are. Checked live: the errands route and the fighter route both pass on
the new engine.

## What changed

A quest word is no longer a command. RUB, PICK, TRACK, LIFT and the rest are gone from
the command list and from `Char.Commands`. Another pack can use the same word for its
own thing and the two never meet.

An act or a verb offer is now an interaction: a verb, attached to one room, one kind
of NPC, or one kind of item. The engine looks for interactions on what the player can
reach, nearest first: what they hold, what is on the floor, the NPCs in the room, the
room.

## Writing an act

An act names exactly one place, and either a verb or a command.

```yaml
# in a room: the form every Brackenford act uses today
- id: apples
  type: act
  verb: pick apples
  room: orchard

# on an item, wherever it lies or whoever holds it
- id: rubbing
  type: act
  verb: rub
  item: headstone

# on an NPC, wherever that NPC stands
- id: greet
  type: act
  verb: salute
  npc: miller

# an existing command that counts when it works on this thing
- id: inscription
  type: act
  command: examine
  item: headstone
```

`if`, `do`, `description` and `feedback` work as before.

### How the words are matched

- A verb of two or more words, and any verb on a room, is matched word for word.
  `pick apples` needs PICK APPLES, not PICK APPLE PIE.
- A one-word verb on an NPC or an item takes its noun from that thing. `verb: rub` on
  the headstone accepts RUB STONE and RUB HEADSTONE, whatever keywords the item file
  gives it. RUB 2.STONE means the same stone LOOK 2.STONE means. It needs a noun: RUB
  alone gets "Rub what?".
- A one-word verb on a room is just that word: TRACK.
- Players can abbreviate each word, the way they abbreviate commands. RU ST works.

### `command:` instead of `verb:`

The command runs first, by its own rules: its roles, its pace, its own error lines. If
it worked on the act's thing, the act fires. Nothing is typed twice.

The command has to say when it worked. It does that by being registered with
`reportsSuccess: true` and returning `true` from its handler. No core command does
this yet. Naming one that does not is a boot error, so you cannot write an objective
that can never finish. See "What I need from you" below.

### `pace`

```yaml
pace: free     # default. Always works.
pace: battle   # held while a swell is open, like a battle command
pace: calm     # refused while the player is fighting
```

A refusal uses up the input. It does not fall through to a command with the same word.

### `hint`

```yaml
hint: active   # default. Listed for the player while it would do something new.
hint: never    # a puzzle. Works, but is never listed anywhere.
```

`never` hides it from GMCP and from any text list. There is no third place it can show.

### Recovery: the lost errand item

An act that is done is not listed again. One exception. If the act has an `if`, and that
`if` passes again while its stage is still current, the engine calls it a recovery and
lists it. PICK APPLES with `if: { lacks_item: apples }`:

| State | Listed | Role |
|---|---|---|
| quest not taken | no | |
| taken, no apples | yes | objective |
| carrying apples | no | |
| apples lost or given to the wrong person | yes | recovery |
| quest finished | no | |

You write nothing new for this. The `if` is the whole signal, so write it to fail while
the player holds what the act gives. An `if` that still passes after the act is done
(`has_item: lantern`) will read as a recovery for as long as the stage lasts. A done act
with no `if` is a plain repeat and stays off the list.

## Offers

```yaml
offer:
  verb: lift sack        # done to the giver (as the grain errand does now)

offer:
  command: read
  item: old-book         # done to this item instead of the giver
```

One of `verb` or `command`, not both. Without `item` the offer needs a `giver`. `pace`
and `hint` work here too. The lines a player gets are the ones you already wrote:
prereqs refuse, choice taken, the current hint while active, `offer.after` when done.

## What the player sees

| They type | Where | They get |
|---|---|---|
| the verb, and it applies | in reach | the act |
| the verb, act is theirs but `if` fails | in reach | `feedback.blocked`, if set |
| the verb, quest not taken yet | in reach | `feedback.before`, if set |
| the verb, quest finished | in reach | `feedback.after`, if set |
| the verb, none of the above | anywhere | "You can't do that here." |
| a word that is nobody's verb | anywhere | "Huh?" |

If the word is also a real command, the command runs instead of rows two to five.

## When two things match

One input does one thing. Never two.

1. A verb typed in full beats an abbreviation.
2. Nearer beats farther: held, floor, NPC, room.
3. An act not yet done beats one already done. So two quests that both want RUB STONE
   at the graves are each paid by their own input, in turn.
4. Then the one that loaded first.

Against commands:

1. an interaction with its verb typed in full
2. a command typed as its real word or alias
3. an abbreviated interaction
4. a command by abbreviation

So PICK APPLES in the orchard is yours even if a PICK command exists, and `n` is always
NORTH no matter what verbs start with N.

## From a script

For things only code can judge.

```js
tapestry.interactions.register({
    verb: "knock",                 // or  command: "examine"
    room: prefix + "arch",         // or  npc: ...  or  item: ...   (full ids here)
    hint: "never",                 // optional
    pace: "battle",                // optional
    when(actor, target) {          // optional
        return true;               // true: applies. A string: does not, say this. Else: does not.
    },
    handler(actor, target) {
        actor.send("...\r\n");
    },
});

tapestry.interactions.listFor(actor.entityId);
// [{ command, on, kind, questId, questRole, questName }]
```

The last three are null unless a quest file declared the action. `questRole` is
`offer`, `objective` or `recovery`. `questName` is the quest's `name`. An interaction
registered from a script is never marked, so petting the dog stays unmarked.

`actor` has `entityId`, `name`, `roomId`, `send`, `sendToRoom`, `hasRole`, `hasTag`.
`target` is null for a room, else `{ id, name, type, templateId }`.

A command opts in to being watched like this:

```js
tapestry.commands.register({
    name: "examine",
    reportsSuccess: true,
    handler(actor, args) {
        if (!found) { actor.send("You do not see that here.\r\n"); return; }
        // ...
        return true;               // only the value true counts
    },
});
```

## For clients

GMCP `Room.Actions`: `{ actions: [{ command: "rub stone", kind: "room" }] }`.
Sent at login and whenever the list changes: a move, a quest step, an act, an item
picked up, dropped or handed over in the room, an NPC walking in or out. `on` is the
NPC's or item's name, and is left out for a room. A quest's action also has `questId`,
`questRole` and `questName`; other actions have none of the three.

## Boot errors you can now get

- an act with no verb and no command, or with both
- an act with no place, or more than one of `room`, `npc`, `item`
- a place that does not exist
- `pace` or `hint` with a value not listed above
- `item`, `command`, `pace`, `hint` or `feedback` on an objective that is not an act
- an offer with both `verb` and `command`, or with neither a giver nor an item
- a verb whose first word is an admin or builder command
- a `command:` that does not exist, is an alias (`ex` for `examine`), or does not
  report success
- a verb with no words in it (`verb: "?"`)
- a script interaction on a room, NPC or item that does not exist

A verb that shares its first word with an ordinary command is allowed. The boot log says
so once, so it is a choice and not an accident.

## What I did not touch, and what I need from you

I changed no file in the core pack and no Brackenford script or content.

1. Core commands opting in. `examine`, `look` (with a target), `read`, `open`,
   `close` need `reportsSuccess: true` and `return true` on the path where the thing
   was really done. Plus `reportsSuccess?: boolean` in the `@tapestry/engine` typings
   for `commands.register`. Until then `command:` has nothing to watch. `look.ts` is
   clean in your tree; `read.ts` is open in it, so that one is yours to time.
2. `item.read` stays. I did not remove or change it. Once READ reports success and
   whatever listens to `item.read` has moved to `command: read`, it can go. Your call
   when.
3. A line under LOOK. "You could: RUB STONE, PICK APPLES." from
   `tapestry.interactions.listFor`. That is the telnet and screen-reader half of
   discovery. It belongs in core `look.ts`. I can write it, or you can; say which.
4. KNOCK, SHOOT, REEL. Still global commands from `ferry.js` and `harvest.js`. They
   can move to `tapestry.interactions.register` as above. KNOCK during the keeper's
   wind-up probably wants `pace: battle` or to stay a command if it is a counter verb.
   Your files, your call.
5. Help files for quest words (`help/rub.yaml` and the rest). They still load. With
   the words gone from the command list, they may read oddly. Content, so yours.

## Limits

- An act names one place. "In this room AND with this NPC present" is written on the NPC.
- No `interactions:` block on room, mob or item files yet. Quest files and scripts only.
