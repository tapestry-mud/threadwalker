# Brackenford harvest playtest

Run from the Threadwalker repository in PowerShell. The world has already been staged.

    & ..\Tapestry-Review-2026-12-20\brackenford\Start-Brackenford.ps1

Connect to localhost on Telnet 40891 or WebSocket 40892. Brackenford keeps separate accounts and progress. Characters made before the quest folders (2026-12-22) carry the old quest log, so start a new one. The earlier playtest still runs from the night directory on 49881.

## Try the village

Wear the knife. Read the board or say hello. MAP lists walking routes and MINIMAP toggles the diagram. SAY WORK starts each of five errands. QUESTS shows the main quest, A Place in the First Dance, alongside side errands. Win archery and take a trade in either order. The final objective completes when you dance. Lost an errand item? Repeat its collection step while the job is active. QUESTS leads with the next step of the main quest.

Try jobs freely. At combat level 5, TRADECRAFT shows which mentors will take you. Accept at the mentor in person. This version supports one permanent choice per character. TREE shows the results. REEL on the lantern floor ends the prologue after you earn your ribbon. Greyback and the forest remain available.

## Fighter route if you get stuck

Go east from the green to Garrick and SAY WORK. Walk west three times to the watermill and SAY WHEEL. Go east three times and GIVE HOOP TO GARRICK. REMOVE KNIFE and WEAR SWORD. Go east, ATTACK DUMMY, wait for the opening and type the counter. A clean counter teaches Kick.

Try the other errands, SHOOT at the archery field and hunt beyond the northern gate. REST between fights. At level 5 go back to Garrick and SAY ACCEPT FIGHTER. That starts his lesson: go east and land a clean counter on the dummy, then go west twice and north five times and BASH WOLF. GET PELT FROM CORPSE and sell it to Pella, south of the green. The Bent Spoon is south twice from the green, and the lantern floor is east of the inn.

## How the village is built

Every quest is a folder or file under quests. The file says who offers it and on which words, what the player must do, and what it pays. Items only one quest uses live in that quest's items folder.

    quests/main/line.yaml           the main quest line: its chapters, in order
    quests/main/first-dance/        chapter one
    quests/errands/<name>/          the five SAY WORK errands
    quests/lessons/kick/            the practice dummy lesson
    quests/festival/archery/        the red crow
    quests/trades/                  the apprenticeship choice and its three trades

The engine reads these at boot and refuses to start if a quest names something that does not exist. The message lists the file and what it needed. Scripts are left with what is not a quest: the SHOOT and REEL games, the map, the welcome and TRADECRAFT.

Telnet routes play the village the way a player would, against a running copy. Run them after any quest edit. The third checks that a quest log survives quitting and a restart, and prints how to run its second half.

    node tests/playthrough/fighter-route.mjs 40991
    node tests/playthrough/errands-route.mjs 40991
    node tests/playthrough/return-route.mjs 40991

quests/README.md is the reference for writing a quest file.

They need an admin in that copy's server.yaml to skip the level 5 grind. The header of tests/playthrough/route.mjs says how.

## Development

The village is a standalone alternate world pack. Stage.ps1 copies the local village content and shared presentation files plus the previous build's core pack. The launcher uses engine-story with tapestry.quests.recordMilestone. Rebuild it from the Threadwalker root with the village stopped using the following command.

    dotnet build ..\tapestry\src\Tapestry.Server -o ..\Tapestry-Review-2026-12-20\brackenford\engine-story

Rebuild the core TypeScript before staging quest command changes. Run .\brackenford\Stage.ps1 after edits, then restart the village. Staging copies files in place and preserves saves. If renaming content, check for stale pack files in the staging directory.

The verified pre-village archive is in the sibling Tapestry-Review-2026-12-20 directory under before-brackenford-20261222-182952.zip. It includes the source tree excluding dependency installs, worktrees and Git metadata, plus the complete night playtest. Treat it as private because it contains player saves.
