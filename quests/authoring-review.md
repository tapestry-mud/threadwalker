# Quest line review from the Threadwalker side

This answers section 11.7 of Rocky’s December 22 design. The review covers the files and the recorded routes. The cemetery and rider below are candidate scenes from the story discussion. Only First Dance is authored in the line.

## First decision

Keep the line, stages, checks and effects. Author the next two chapters with these tools. Before expanding the engine, put the level 3 hunt through a fresh character’s eyes. It is the cheapest place to learn whether the quest log teaches play.

## Where the current chapter loses a new player

The first stage of [First Dance](main/first-dance/quest.yaml) opens with the pelt. All four goals are active together. There is no change at level 3. The hint assumes a sword from Garrick and Bash from Fighter. A future Scholar has a barley knife and can use ATTACK immediately. The [fighter route](../../tests/playthrough/fighter-route.mjs) grants level 5 before combat, so its successful ending tells us little about this interval.

I would split the chapter into these stages.

1. **Village work.** Lead with local actions and show the three teachers. A check on combat level 3 moves the story on. Keep archery independent so an early win always counts.
2. **The lamb pen.** At level 3 give the player a reason to leave. “Your sister has spent all morning counting the lambs. She gets eleven every time. There were twelve when you shut the gate.” Have Lysa point out the tracks. Use the stage’s tell for the scene and the objective for the commands. From the green go north four times. ATTACK STOAT starts a fight and swings continue automatically. FLEE if hurt. REST somewhere safe and STAND before moving. The stoat is practice. Go north once more and ATTACK WOLF. The dummy and Kick can stay optional.
3. **Proof.** Use kill on wolf, then teach GET PELT FROM CORPSE. Give the wolf its own pelt template. Currently both fox and wolf carry pelt. If pickup happens before the stage opens, a has_item check can recognize the proof already carried. Decide whether a friend handing over a pelt is acceptable. Ownership alone cannot prove who looted it.
4. **Market Row.** RECALL, then SOUTH. Offer a real choice between wearing the pelt and selling it. Say what the objective actually measures. A visit proves arrival. If the lesson requires payment, use a successful trade event with the item and merchant. LIST, SELL PELT, BUY DRAUGHT and QUAFF DRAUGHT are the useful examples. Show the cloak as a savings goal. Check the actual prices against a poor character’s purse before requiring any purchase.
5. **Apprenticeship and reel.** If still below 5, explain how to earn the remaining experience through hunts and jobs. Check archery done and apprenticeship taken. Keep the specialist lesson independent. The final REEL and the light end the playtest.

Remove the “just need a trade” shortcut in SHOOT. Point to QUESTS whenever the game cannot know which prerequisite is left. At the end of the dummy drill the Fighter is in the yard, two rooms east of the green. Give directions from there.

## 1. What fits the next two chapters?

| Candidate beat | Current tools | Boundary |
| --- | --- | --- |
| Follow the light and inspect the marker | visit, then act in the cemetery | Let a previous rubbing change what Merrin recognizes. The existing letter errand stays optional. |
| Find out who left the flowers | respond, deliver, check | Use a named item or completed errand when that is the fact the story needs. |
| Calm the mare and help the rider | act, respond, stage tell | Personal recognition is private text. A horse that moves through shared rooms needs encounter code. |
| Defend the village together | kill for a solo target, milestone for a custom encounter | The current kill watcher credits the killer. Decide who participated before using it for a required shared battle. |
| See the arrival from the other side years later | check for prior choices, then a new scene | A remembered horse name needs durable personal data. Keep it in the pack until a second story needs the same facility. |

### Reuse group XP eligibility

Core already builds a list of combatants and their online group members in the room in `scripts/progression/progression.ts` on `combat.kill`. It deduplicates that list and applies the optional `active_xp` filter. The engine then publishes `mob.killed` with the killer as source. The quest watcher only advances that player's kill goals.

For shared kills, reuse the participant list before XP scaling. Capture eligible active objectives at the time of the kill so a quest unlocked by the resulting level gain cannot claim that same kill. Credit each matching player once. Keep group membership policy in the core pack and let the engine advance the objectives. Avoid listening for XP gains because a high level helper may earn zero XP.

Keep individual demonstrations such as landing a Bash personal. Leave the physical drop on the corpse for the group to divide. If the whole party needs story credit for one wolf, use the shared kill for progress and keep the pelt as loot. Requiring a pelt from each player would still require multiple drops.

## 2. Trade branches

Use a separate quest for each trade with a class prerequisite, a shared choice, and one chapter check for that choice being done. Give the player a clear lead to the correct mentor. Use taken when the story needs an identity and done when it needs demonstrated mastery. Keep the base trade separate from later earned branches. A pick-one choice would prevent a Fighter from collecting both Knight and Berserker.

## 3. Hidden discoveries

Room entry and speech cover the current village. An artifact book read in an ordinary room is the first useful counterexample. Acquiring it, trading it, and deliberately reading it have different meanings. Use the book’s successful read action to offer the quest. Show the offer again on reread if it could not start. Only introduce a generic item trigger if that pattern recurs. A class prerequisite becoming true while the player stands in a room is also different from entering it.

## 4. Script ownership

Keep SHOOT’s moving targets in Threadwalker. Its one milestone is already the right boundary. Keep the first reel’s performance and private dialogue here too. Let the quest own eligibility and rewards. Check the order of chapter handoff before adding chapter two. RecordMilestone can finish the quest and start the next chapter before the script prints the light among the graves.

First arrival is the stronger candidate for reuse. Use an explicit once-per-character origin grant for starting race, class and equipment, with clear retry behavior. Keep village prose in the pack. The current arrival handler writes recall on every login, which will conflict with a later move away from home.

## Handoff details

Keep short local ids and strict validation. Use explicit combat track maps in the guide. The bare number examples depend on an unregistered main track in this world. Document that custom checks need an event that causes reevaluation. A new day or a change in another player’s state need not cause any of the current player events.

For the next manual playthrough, win archery early, skip the smithy, reach level 3 through errands and follow only the guidance available to a knife-carrying villager. Record the level and purse on reaching Pella, then take Hunter or Scholar. This should be a disposable playthrough. Keep tests for durable rules such as early credit and chapter eligibility.
