---
release: 0.4.0
specs: [threadwalker-world.md]
---

# Brackenford Becomes The Game

## Why

The hub-and-threads world never gave a new player a reason to take a second step. Brackenford
does: a village on the eve of a festival, errands that teach the commands, lessons that teach a
trade, and one main quest line that can carry the rest of the game. It was built and played as
a staged side world under `brackenford/`. The publish and deploy workflows only ever read the
repository root, so the side world could not ship.

## What changed

- Brackenford's `areas/`, `quests/`, `scripts/`, `help/`, `pack.yaml` and `properties.yml`
  moved to the repository root. The hub, the corridor, the six `tw-*` thread areas, the oracle
  scripts, the Last Fare quest and their tests were removed from the root.
- `strings/`, `tags.yml`, the MOTD and the color palette were already shared and stay.
- The world depends on `@tapestry/core` 0.2.0 and engine 0.2.0, and no longer on
  `@tapestry/oracle`.
- `server.yaml` spawns new characters on the village green.
- `playtest/` holds the local staging and launch scripts. It is not part of the world.

## What was kept

- The last release of the old world is 0.3.3: git tag `last-shift-0.3.3`, and the registry
  still serves that version.
- Work on the old world that was never released (the Selvedge hunts) is at git tag
  `last-shift-hunts-unreleased`.

## Not done here

`threadwalker-world.md` still describes the retired world. A spec for Brackenford is owed.
