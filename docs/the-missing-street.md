# The Missing Street

This is the first arc after The Last Shift. It ends around combat level 40. The current core cap stays at 50. The long-term target is 250, with more room for skill mastery and group hunts above this arc.

## Starting a playtest

A graduate can use `RECALL`, walk north from Waystone Square and type `TAPESTRY`. At the First Door, `ENTER CITY` reaches the same hall. `ENTER TEAR` follows the first unfinished memory after graduation. To meet a party out of order, everyone types the same named entrance. There is no minimum level or group size.

| Level | Entrance | Hunt | Boss | Side trail | Boss equipment | Manual |
| --- | --- | --- | --- | --- | --- | --- |
| 6â€“11 | ENTER FORGE | The Fourth Knock | Harl | Weathered leather belt | Rail maul | Bash |
| 11â€“17 | ENTER TIDE | The Drowned Line | Vessa | Heart-shaped medallion | Translucent robe | Kick |
| 17â€“23 | ENTER BLOOM | Orchard Under Stone | Briar | Helm of the Eye | Black gameson | Parry |
| 23â€“29 | ENTER WATCH | The Borrowed Sky | Oris | Boots of Flying | Signal spear | Bash |
| 29â€“35 | ENTER INK | The House of Names | Nim | Ball of flames | Brass signet | Kick |
| 35â€“40 | ENTER HUSH | The Other Selvedge | Echo | Watcher Ring | White bracer | Parry |

`MAP` gives routes to the boss, side equipment and white cord. `MINIMAP` shows nearby rooms. There are alternate paths around the hostile sentries. Taking a shortcut skips the XP from enemies left alive.

`CHRONICLE` inside a hunt shows the tells, the rare prize and the manual. From town, use a keyword such as `CHRONICLE INK`. Cleared entries preserve the story for rereading. After all six, visit Nell at the Crooked Needle west of the square and `SAY LAST CAR`. She gives each character one readable, wearable Key to Platform Zero. The earlier fare quest changes her dialogue.

## Shared fights and rewards

- Harl gives the answer with the opening. From Vessa onward, read the movement. Nim introduces `SEVER`. The Echo rotates pairs of possible moves after each resolution. The shortest base answer window is 4.8 seconds.
- Pull the white cord with `TUG` while idle for a scene. During a fight, pull on the signal for two extra seconds on one opening. Only the first successful pull per blow counts.
- Fighters and their group in the boss room earn the memory. Successful helpers who stay at the cord earn it too. Ordinary kill XP uses the core combat and group rules. First-clear memory XP is personal and granted once.
- The local area reset checks for missing mobs every 1,200 ticks, two minutes at 100 ms per tick. A living boss keeps its gear. Entering, leaving and looking never reroll loot.
- Each boss carries its regular piece. A 30% independent manual roll goes into inventory for `PEEK`. A 1% artifact roll equips the item in a different slot for `LOOK`. Artifacts can affect the fight. The boss leaves one shared corpse for manual distribution. No binding or automatic allocation.
- `LEAVE` returns to the Hall. `RECALL` uses the character's home. The school still uses Oracle's shared run and private Unraveling.

## LF equipment notes

Names and stat themes come from the Legends Forgotten archive in `Ideas`, particularly `eq6to49.html`. These are local adaptations. The LF level is a reference for future balancing, independent of the current holder.

| Prize | LF level | Current holder | Wear keyword | Current bonuses |
| --- | --- | --- | --- | --- |
| Black battle gloves | 15 | Harl | BATTLE | 20 HP, 1 STR, 1 DEX |
| Dagger carved with Golden Hawks | 20 | Vessa | HAWKS | 5d6+6, 1 DEX, 2 STR |
| Necklace of Emerald Flowers | 20 | Briar | EMERALD | 25 HP, 25 mana, 1 DEX, 2 LUC |
| Plates of Kanas | 20 | Oris | KANAS | 35 HP, 35 MV, 1 DEX |
| Shadow of Karanas the Dark Daekan | 25 | Nim | KARANAS | 50 HP, 50 mana, 2 LUC |
| Blade of Kalvaras | 20 | Echo | KALVARAS | 8d6+12, 3 STR, 3 LUC |

The rail maul and signal spear are local weapon upgrades. The white bracer deliberately trades HP for offense. The Boots of Flying improve movement and dexterity. They do not unlock flight.

## Tuning

The six bands are hunting recommendations. Regular enemies pay 32–71 XP before level scaling. Bosses pay 68–108 XP plus a personal one-time 32–52 XP. Budget several circuits per band. The combat curve still takes 12,097 cumulative XP to reach 40. Leave the school and existing character levels intact.

Each circuit includes an optional weapon trail, marked on MAP. The riveter carries a pick, the salvor an axe, the beekeeper a knife, the falconer a lance, the binder a saw and the bellfounder a tuning fork. Weapon holders and hostile sentries use movement tells. A successful counter takes 42% of their maximum HP. The weapon changes both sides of the fight. Look before attacking. Hostile sentries opt into the core active_xp tag. More than 90 seconds without player input forfeits that player's kill share. Any input counts, including chat.

Use CHRONICLE STORY to read the recovered memories in order. The journal stays quiet during travel. The relay cord plays a separate witness account outside a fight.

The areas are authored in `areas/tw-*` using the engine's normal room, spawn, mob and item loaders. No LLM is required. The thread directory, dialogue, reward IDs and first-clear XP live in `scripts/hunts/chapters.js`. Keep the keys stable because characters save them in `selvedge_chapters`. Tune individual gear in the item YAML and individual boss timing in the mob YAML. Changing the global XP curve for 250 should include a review of existing character XP and the assumptions in the leveling test.

For player feedback, note starting level, equipment, which tells were readable, which exits were hard to find and whether there was a reason to invite a friend. The tests cover content links and reward rules. The live playtest runner is disposable.
