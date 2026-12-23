# Brackenford harvest playtest

Run from the Threadwalker repository in PowerShell. The world has already been staged.

    & ..\Tapestry-Review-2026-12-20\brackenford\Start-Brackenford.ps1

Connect to localhost on Telnet 40891 or WebSocket 40892. Returning Brackenford characters keep their archery and apprenticeship credit. Brackenford keeps separate accounts and progress. The earlier playtest still runs from the night directory on 49881.

## Try the village

Wear the knife. Read the board or say hello. MAP lists walking routes and MINIMAP toggles the diagram. SAY WORK starts each of five errands. QUESTS shows the main quest, A Place in the First Dance, alongside side errands. Win archery and take a trade in either order. The final objective completes when you dance. Lost an errand item? Repeat its collection step while the job is active.

Try jobs freely. At combat level 5, TRADECRAFT shows which mentors will take you. Accept at the mentor in person. This version supports one permanent choice per character. TREE shows the results. REEL on the lantern floor ends the prologue after you earn your ribbon. Greyback and the forest remain available.

## Fighter route if you get stuck

Go east from the green to Garrick and SAY WORK. Walk west three times to the watermill and SAY WHEEL. Go east three times and GIVE HOOP TO GARRICK. REMOVE KNIFE and WEAR SWORD. Go east, ATTACK DUMMY, wait for the opening and type the counter. A clean counter teaches Kick.

Try the other errands, SHOOT at the archery field and hunt beyond the northern gate. REST between fights. At level 5 go back to Garrick and SAY ACCEPT FIGHTER. Use WORK at the smithy to revisit the lesson. Go west once and north five times to try BASH WOLF. The Bent Spoon is south twice from the green, and the lantern floor is east of the inn.

## Development

The village is a standalone alternate world pack. Stage.ps1 copies the local village content and shared presentation files plus the previous build's core pack. The launcher uses engine-story with tapestry.quests.recordMilestone. Rebuild it from the Threadwalker root with the village stopped using the following command.

    dotnet build ..\tapestry\src\Tapestry.Server -o ..\Tapestry-Review-2026-12-20\brackenford\engine-story

Rebuild the core TypeScript before staging quest command changes. Run .\brackenford\Stage.ps1 after edits, then restart the village. Staging copies files in place and preserves saves. If renaming content, check for stale pack files in the staging directory.

The verified pre-village archive is in the sibling Tapestry-Review-2026-12-20 directory under before-brackenford-20261222-182952.zip. It includes the source tree excluding dependency installs, worktrees and Git metadata, plus the complete night playtest. Treat it as private because it contains player saves.
