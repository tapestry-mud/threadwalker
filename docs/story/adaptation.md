# Staging The Missing Street in Threadwalker

**Design draft.** [Read the script first](the-missing-street.md). This page is for adapting it after review. The [current playtest](../the-missing-street.md) still uses six hunts and their original memories.

## What we can use today

| What the writer needs | Current example | Adaptation |
| --- | --- | --- |
| Revisit a place at a particular time | [Shared entrances](../../scripts/hunts/route.js) | Give each moment its own stable destination. Two friends entering the same moment meet. Keep the present town available for recall and trade. |
| Find a familiar path by memory | [Waystone Square](../../areas/hub/rooms/hub-entry.yaml), [Spindle Alley](../../areas/hub/rooms/alley.yaml), [Platform Zero](../../areas/hub/rooms/platform.yaml) | Keep bearings consistent between eras. Make a changed route visible in the prose and on the map. |
| Learn something by speaking or delivering a keepsake | [The Last Fare](../../quests/last-fare.yaml) and [Nell](../../scripts/mobs/tram.js) | Existing examples cover visiting, giving an item, a spoken cue and a different response for a returning character. |
| Two people contribute from different places | [Cord and combat credit](../../scripts/hunts/encounters.js) | Reuse the idea of a remote witness. Today's helper credit is specific to a boss fight. Any new shared action needs its own participation rule. |
| Reread discoveries privately | [Chronicle](../../scripts/commands/chronicle.js) | Current entries replay whole boss memories in chapter order. New scenes need to distinguish what someone saw from what they can now explain. |
| Pace a personal moment | [The Weaver's opening](../../scripts/hooks/weaver-opener.js) | Use short, skippable sequences in safety. Preserve the outcome on a skip and offer a replay after a disconnect. |

## Keep the town shared

The last conductor currently stands at Platform Zero even after Nell welcomes him back. Make it possible to tell which moment you're seeing. At the platform he repeats the same gesture with the same unpunched ticket. At the Needle he can remember what you said yesterday. Someone helping a friend with the old fare can still reach the earlier moment.

Keep the right to revisit a fight separate from progress in a conversation. A friend who arrived for the equipment can leave when the fighting ends. A new player can stay and finish the scene even if someone already emptied the corpse. Never store a player's place in the story on a respawning enemy.

## Preserve the old hunt records

The six keys in [chapters.js](../../scripts/hunts/chapters.js) are saved in `selvedge_chapters`. The current ending, Nell's reward and `ENTER TEAR` all read that history. Keep those records for past hunts. For the new story, track discoveries separately and offer existing characters a way to witness the new scenes without earning duplicate first-clear rewards. A player who owns the Platform Zero key keeps it. A traded key alone proves nothing about what its holder witnessed.

## Where this draft changes the game

The live story has 103 survivors, an orchard, a spell that erases a father's memory, and an Echo signing orders in the player's hand. The draft gives Car Six exactly 24 occupants. Oris remembers his eight-year-old daughter perfectly. She has aged sixty years since he saw her. Those are two different histories. Use one in the main story. Mixing them would bring back the confusion we heard in playtesting.

| Part | Proposed staging | What to keep or change |
| --- | --- | --- |
| 1. The dedication | Open on the measuring tape in the square, fall into the Academy, then return to Ada. | Replace the initial tear scene once. Give returning characters the same discovery at the memorial without replaying creation. Keep the Cutter as the combat lesson. |
| 2. Six buns for a penny | Build Thursday morning around the intact bridge, red cord and scraper. | Reuse the idea of the Shift Bell. Add a forgiving brake test with its own two-ring cue. |
| 3. The last car | Repeat the walk at dusk with the water climbing. | Salvage flood imagery from Tide. Let everyone aboard see the count. Use the running board as a place a player will recognize on Sunday. |
| 4. What they salvaged | Read the repair ledger and identify the memorial in today's square. | Make lowering the rails a personal scene. Let the next visitor still see them upright. |
| 5. One minute of service | Board the stranded car with the Weaver. | Use the existing remote helper pattern at the ladder. Credit the discovery to both positions. |
| 6. The things left standing | Walk Sunday’s arrangement of chairs to find the other blade. | Let a player who missed Thursday inspect the seating plan again. The message for Oris is optional. |
| 7. Receiving | Run the rescue in its own shared night, followed by a morning anyone who finished can revisit. | Allow friends to join someone who opened the night. Give helpers access to the witnessed rescue. Preserve the quieter reunion for personal replay. |

**New work to prototype.** The current combat clock chooses between two attack lines. The last rescue calls for three ordered surges, each with a distinct action at either end. Prototype that sequence in the pack. Define one success per surge, simultaneous responses, recovery when a helper leaves, and who can restart after a defeat. Never rewind a surviving party because one fighter fell. Treat the script's multiword commands as intent. Start with existing verbs, short speech cues and explicit aliases. Offer a visible alternative to any guessed phrase.

**Protect the hunt loop.** Keep the six current destinations open for groups, leveling and transferable equipment. Retire contradictory main-story passages when switching over. Harl can make rail fittings, Vessa can patrol a different flooded line, and the kite fort can remain a dangerous place for a gear run. Revise or rename its captain before putting a second Oris in the world. Keep the Echo's rotating combat mechanic. Decide its independent motive before turning that encounter into a side quest.

**Resolve the key before release.** The current brass key promises a rescue of the Weaver. In this draft the Weaver is already home. Keep the item and its stats, give Nell's son a new reason to have it, and point its inscription toward the tug below the stone. The reunion stays optional.

## First playtest

Build only the present square, Thursday's brake test and the return to the memorial. Have one player who reads descriptions and one who navigates by minimap explore independently. Can they find the scraper back in the present and explain what the two iron bars used to be? Can a player who heard the scene through speech do it too? If the answer is no, improve the repeated landmark or the action before adding another journal explanation.
