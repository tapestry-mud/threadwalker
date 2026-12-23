import * as tapestry from "@tapestry/engine";
import { beginTips } from "../commands/tips.js";
import { syncRecall, ACADEMY } from "../frontier.js";

// The Weaver first-login opener (spec "The Story", the inciting incident;
// output-cadence-cutscenes spec, slice 2). Plays once, before a brand-new
// player is ever handed control, then drops them at the Academy. Plants the
// mystery the whole game investigates (where is the Weaver, what happened
// to the Loom) and ties it directly to the player's own threadwalker gift:
// the same rupture that took the Weaver is what pulled the player in and
// changed them. Consistent with the hub-keeper's established fiction
// (scripts/mobs/hub-keeper.js): "The Weaver used to stand right where you
// are. Nobody has seen them since the Loom went quiet." That "right where
// you are" is the Tapestry Hall, where the keeper stands and where this
// opener stages the Weaver. The keeper also says the Loom itself is
// undiscovered ("I have never found the door") - so this opener never
// claims the player wakes up IN the Loom, only that they wake up back at
// the Academy after being swept through the weave. Do not
// contradict that line in any future rewrite of this file.
//
// Beat text is data, not hardcoded engine prose (the engine owns pacing;
// content owns words). pauseAfter is in engine ticks, 100ms each
// (CutsceneManager.DefaultPauseAfterTicks is 20, about 2s) - the numbers
// below are hand-tuned for dramatic timing, not the engine default.
//
// ASCII only; braces on all control flow.

var OPENER_SEEN_PROPERTY = "weaver_opener_seen";
var STARTER_BLADE = "tapestry-mud-threadwalker:starter-blade";

var WEAVER_OPENER_BEATS = [
    { text: "At the <tw.heading>Tapestry</tw.heading>, the Weaver works a single <tw.weave>violet thread</tw.weave>.", pauseAfter: 25 },
    { text: "You know the rhythm by heart. Over, under, pull.", pauseAfter: 22 },
    { text: "<tw.weave>Snap.</tw.weave>", pauseAfter: 12 },
    { text: "White light spills through the tear. The Weaver cries out.", pauseAfter: 18 },
    { text: "You reach for their hand. Your fingers close on the <tw.weave>thread</tw.weave>.", pauseAfter: 17 },
    { text: "<tw.weave>The whole world comes loose.</tw.weave>", pauseAfter: 27 },
    { text: "\r\nYour knees hit the scuffed floor of the <tw.heading>Academy</tw.heading>.", pauseAfter: 18 },
    { text: "Behind you the Tapestry hums. The Weaver is gone.", pauseAfter: 21 },
    { text: "Under your skin, a <tw.weave>violet thread</tw.weave> pulses in time with your heart.", pauseAfter: 16 },
    { text: "You are a <tw.gift>threadwalker</tw.gift>.", pauseAfter: 0 }
];

function hasSeenOpener(entityId) {
    return !!tapestry.world.getProperty(entityId, OPENER_SEEN_PROPERTY);
}

function playWeaverOpener(entityId) {
    // Re-check at the moment we actually start: the deferred tick below gives a second
    // caller (character.created and player.login can never both fire for the same
    // connect, but a defensive re-check costs nothing) a chance to have already set it.
    if (hasSeenOpener(entityId)) { return; }

    tapestry.cutscene.play(entityId, WEAVER_OPENER_BEATS, { skippable: true }, function () {
        // Set BEFORE the teleport, and only here (never at cutscene start): if the player
        // disconnects mid-opener, onComplete never fires, the flag stays false, and the
        // very next player.login (or, if the connection never even reaches persistence,
        // there simply is no next login yet) replays the opener from the top instead of
        // leaving a fresh character stranded with no path into the game (see the CRITICAL
        // gap Task 14 found: LocationRoomId is never otherwise set for a new character).
        tapestry.world.setProperty(entityId, OPENER_SEEN_PROPERTY, true);
        // Spec 9.1: school is a real fight now, so nobody walks in empty-handed.
        // Granted here because this callback already fires exactly once, on first
        // connect, and it lands in the fiction: you come to holding something.
        var blade = tapestry.items.spawnToInventory(STARTER_BLADE, entityId);
        if (blade) {
            tapestry.world.send(entityId, "\r\nYou find a <item>shortsword</item> in your hand. Type <tw.command>WEAR SWORD</tw.command> to ready it.\r\n");
        }
        tapestry.world.teleportEntity(entityId, ACADEMY);
        tapestry.world.sendRoomDescription(entityId);
        beginTips(entityId);
    });
}

function maybeStartOpener(entityId) {
    if (!entityId) { return; }
    if (hasSeenOpener(entityId)) { beginTips(entityId); return; }
    if (tapestry.cutscene.isActive(entityId)) { return; }

    // Let the queued MOTD finish before the first beat. We show the Academy on arrival.
    var handle = tapestry.schedule.every(1, function () {
        try {
            tapestry.schedule.cancel(handle);
            playWeaverOpener(entityId);
        } catch (err) {
            // graceful: never throw into the engine loop (tick handlers run outside any
            // command dispatch's own error boundary).
        }
    });
}

// Fires exactly once per character, the moment chargen commits - the true "first ever
// connect" hook for a brand-new player.
tapestry.events.on("character.created", function (evt) {
    try {
        syncRecall(evt && evt.sourceEntityId);
        maybeStartOpener(evt && evt.sourceEntityId);
    } catch (err) {
        // graceful: never throw into the engine loop.
    }
});

// Fires on every subsequent login. A no-op once weaver_opener_seen is true; the only
// time it actually starts the opener is the narrow disconnect-mid-cutscene edge case
// above, where character.created already fired once but never got to completion.
tapestry.events.on("player.login", function (evt) {
    try {
        syncRecall(evt && evt.sourceEntityId);
        maybeStartOpener(evt && evt.sourceEntityId);
    } catch (err) {
        // graceful: never throw into the engine loop.
    }
});
