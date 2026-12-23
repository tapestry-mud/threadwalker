# Brackenford harvest playtest

For the staged harvest playtest use PowerShell from the Threadwalker checkout.

    & ..\harvest-playtest\Start-Brackenford.ps1

Connect to localhost on Telnet 41091 or WebSocket 41092. Start a new character. The revised first chapter has different saved stages. This copy uses its own data directory.

## The harvest

Wear the knife. READ BOARD or SAY HELLO. MAP lists routes. MINIMAP toggles the diagram. QUESTS leads with the next story objective. LIFT SACK helps your father at the barn. SAY WORK starts jobs at the green, smithy, lodge and inn. A lost sack requires abandoning that errand and starting it again.

At level 3, follow the tracks north. ATTACK STOAT at the oak is optional. Go one more step north and ATTACK WOLF. GET PELT FROM CORPSE, RECALL and go south to Pella. Keep the hide or sell it. LIST shows her stock. Hunt and run errands until level 5. TRADECRAFT lists your teachers. The ribbon can be earned at any time.

Each teacher has a practical lesson. Choosing a trade is enough for the first dance. REEL leads into the cemetery story. The Ferry Arch supports companions in the same room. KNOCK distracts the keeper when he turns on a friend. The last conversation is at the barn.

See [the writer's copy](../docs/story/brackenford.md) for spoilers.

## Development

Use the quest line engine and build the current tapestry-packs core TypeScript before staging. The harvest requires the core Peek success and group kill credit events. With this copy stopped, run from the Threadwalker checkout.

    dotnet build ..\tapestry\src\Tapestry.Server -o ..\harvest-playtest\engine-story
    .\brackenford\Stage.ps1 -Dest (Resolve-Path ..\harvest-playtest).Path -TelnetPort 41091

See [the quest guide](quests/README.md). The three manual routes in tests/playthrough use a separate boot and an admin for accelerated leveling. They skip the natural level 3 to 5 pacing.

The verified pre-village archive is in the sibling Tapestry-Review-2026-12-20 directory under before-brackenford-20261222-182952.zip. It includes the source tree excluding dependency installs, worktrees and Git metadata, plus the complete night playtest. Treat it as private because it contains player saves.
