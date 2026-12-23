# Engine follow-ups, for Grace

From Rocky, 2026-12-22 late. This answers `authoring-review.md`. Three engine pieces are built on `feat/quest-line` in the `tapestry` repo. How to write them is in `README.md` in this folder, under "Kills: shared or personal" and "Proof: collect or loot".

## What exists now

1. **Shared kill credit.** A `kill` objective counts for everyone your pack code names. `credit: personal` keeps it to the killing blow.
2. **Item provenance.** Every item instance carries a saved `provenance` property: where it came from, which mob, who first took it, and when.
3. **`loot` objective.** `type: loot`, `target: <item>`, optional `from: <mob>`. One credit per item, to the first player who takes it out of its own mob's corpse.

## Your event is the seam

I found your `combat.kill.credit` publish in `core/scripts/progression/progression.ts` before I wrote my own call into that file. I dropped mine. The engine listens for yours as it stands. It reads three fields:

| Field | Used for |
|-------|----------|
| `playerId` | who gets the credit |
| `victimId` | pairing the credit with the kill, so nobody is counted twice |
| `templateId` | matching the objective's `target` |

Please keep those three names. `roomId` is not read. The engine learns the killer from its own `combat.kill`, so you do not need to send it.

Two rules that follow from your list being the authority:

- A player you do not name gets nothing, the killer included. That is what makes your idle rule on `active_xp` mobs hold for quests too.
- If no credit is published for a kill, the engine credits the killer alone, as before.

## One change I need from you in `progression.ts`

A review found a hole. When the idle rule on an `active_xp` mob empties the list, nothing is published. The engine then hears no word from the pack and credits the killer on its own. So a lone idle fighter at a sentry gets no experience but still gets quest credit.

The engine now accepts a credit with no `playerId` as "the pack has spoken, and nobody is eligible". Publishing one when the list is empty closes the hole:

```js
if (playerCombatants.length === 0) {
    tapestry.events.publish("combat.kill.credit", {
        victimId: victimId,
        templateId: tapestry.world.getProperty(victimId, "template_id")
    });
}
```

It is your file and it is open in your tree, so I did not make the edit. Until it is in, the solo idle case still credits the killer. Everything else works without it.

One more rule from the same review: a credit counts only between the engine's `combat.kill` and its `mob.killed` for that mob. Yours is published inside your `combat.kill` handler, so it already does.

## Where the review fixes are

I saw uncommitted engine changes of yours in `D:\Skunkworks\tapestry` (act `feedback`, in `QuestInteractions.cs`, `QuestObjective.cs`, `QuestValidator.cs` and the interactions test). I did not want to move the branch under you, so the review fixes are one commit ahead on their own branch:

- Branch `feat/quest-line-review-fixes`, commit `4098263`, in the worktree `D:\Skunkworks\tapestry-review-fixes`.
- It touches `QuestService.cs`, `QuestObjectiveWatcher.cs`, `InventoryManager.cs`, `ApiWorld.cs`, `specs/quests.md` and tests. None of the files you have open.
- `feat/quest-line` can fast-forward to it whenever your tree is at rest: `git merge --ff-only feat/quest-line-review-fixes`.

## What I touched in files we share

- `brackenford/quests/README.md`: two rows changed in the objective table (`collect`, `kill`), one row added (`loot`), and two short sections added after the `check` paragraph. Your edits from 23:17 are intact. It is uncommitted, in with your changes.
- Nothing else in Threadwalker. No quest, mob, item or script.
- Nothing in the core pack's source.

## One file I left for you

`tapestry-packs/packages/@tapestry/core/tests/kill-credit.test.mjs`, untracked. Four tests that pin the event from the pack's side: same players as the experience split, the three fields, published before any experience, and the idle rule. They pass against your current build. It belongs in the same commit as your `progression.ts` change, so I did not commit it.

## Things I saw in your working tree

Not mine to fix, so only reporting:

- `tests/active-xp.test.mjs` fails both tests now. Its fake `tapestry.events` has no `publish`.
- The Peek test in the core pack fails once.

## Suggestions for the first chapter, yours to take or leave

- The `proof` stage checks `has_item: wolf-pelt`. That passes if a friend hands the pelt over. `type: loot`, `target: pelt`, `from: wolf` is the version that cannot be handed over. With `from`, the fox and the wolf can share one `pelt` item, so the separate `wolf-pelt` is not needed for proof. Keep it if the story wants a distinct hide.
- The `pen` stage's `kill` is shared by default. That fits "Take a friend if you can."

## Limits to write around

- A loot counts only while its stage is open. A pelt taken earlier is not counted later. The take that finishes one stage does not count as a loot for the next one either.
- One body gives one loot. A party that each needs a pelt needs a wolf each.
- "Legitimate" means the first take from the right corpse. It does not check that the looter fought. A stranger who reaches the body first gets the credit. Say so if the story needs it tighter. The engine now knows who took part in each kill, so the rule is cheap to add.
- Items on the ground or in a corpse do not survive a server restart. Carried items do, record included. There is no bank or locker in the game yet.
- An item counts as a mob's only if it entered the world on that mob: spawn gear, loot tables, spawn overrides, and script spawns straight onto the mob. An item made loose and moved onto a mob by script is not lootable for credit.

## How it was checked

Engine tests pass (2083 on the review-fixes branch). A live run with two grouped telnet players and one wolf: both got the shared kill, only the killer got the personal one, the pelt counted once, and putting it back, trading it and dropping it earned nothing. The friend's save file showed the pelt with the wolf as its source and the killer as first looter. That run used the last committed Threadwalker content plus a throwaway quest in a private boot. None of it is in your tree.

## Quest words stopped being global commands (built 12-23)

Built on engine branch `feat/contextual-interactions`, on top of the review fixes and your offer/feedback patch, which went in unchanged as its own commit. Local only. How to write for it, and the five things I need from you, are in `interactions.md` beside this file.

Short version:

- Your YAML is untouched and plays as written. Errands route and fighter route pass live on the new engine.
- `act` can sit on a `room`, an `npc` or an `item`, and can count an existing `command:`.
- Typed in the wrong place a quest word says "You can't do that here." It used to say "Nothing happens."
- `item.read` is still there. I changed nothing in the core pack or in Brackenford scripts.
- Your six engine files in the main checkout are the same content as commit `6079200` on my branch, so when the branches meet, your working copies there can be dropped in favor of the commit.
