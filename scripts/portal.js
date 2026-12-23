import * as tapestry from "@tapestry/engine";
import { startRun, heldThreadFor } from "@tapestry/oracle";
import { beginSchoolRun } from "./oracle/school-book.js";
import { frontierRoomFor, graduated, SCHOOL_TEMPLATE, HALL, SCHOOL_DOOR } from "./frontier.js";
import { enterHunt, nextChapter } from "./hunts/route.js";

// portal.js - what happens when you walk into a portal fixture (spec 4).
//
// School entry is public by default. Only ENTER HARD selects its private replay.
// WHY A FIXTURE AND NOT A KEYWORD EXIT: keyword exits are invisible in the room
// render (ApiMessaging.SendRoomDescription builds its exits line from directional
// exits only), which is exactly the invisible-command failure this design deletes.
// A floor fixture IS rendered and IS look-able. So the portal is an item and this
// override is what makes ENTER see it.
//
// CROSS-PACK IMPORT: a bare `import { ... } from "@tapestry/oracle"` resolves to
// that pack's dist/scripts/index.js (TapestryModuleLoader's EntryRelFile), the
// same convention @tapestry/cooking uses for its `import * as survival from
// "@tapestry/survival"` interop (scripts/cook-buff.ts). startRun and
// heldThreadFor are re-exported through oracle's scripts/index.ts as part of
// this task; neither was reachable from outside the pack before.
//
// ASCII; braces on all control flow.

var THREAD_PORTAL_TAG = "thread_portal";
var HUB_PORTAL_TAG = "hub_portal";

function findPortalInRoom(roomId, keyword) {
    var items = tapestry.world.getEntitiesInRoom(roomId, "item") || [];
    var lower = String(keyword || "").toLowerCase();
    for (var i = 0; i < items.length; i++) {
        var id = items[i].id;
        var isPortal = tapestry.world.hasTag(id, THREAD_PORTAL_TAG) || tapestry.world.hasTag(id, HUB_PORTAL_TAG);
        if (!isPortal) {
            continue;
        }
        var keywords = tapestry.world.getEntityKeywords(id) || [];
        for (var k = 0; k < keywords.length; k++) {
            if (String(keywords[k]).toLowerCase() === lower) {
                return { id: id, name: items[i].name };
            }
        }
    }
    return null;
}

function numberProp(itemId, name, fallback) {
    var raw = tapestry.world.getProperty(itemId, name);
    var n = parseInt(String(raw), 10);
    if (isNaN(n)) {
        return fallback;
    }
    return n;
}

/** Walk a thread portal. Returns nothing; every failure path messages the actor
 *  and leaves them standing where they were. */
export function enterThreadPortal(actor, portal, keyword) {
    var templateId = String(tapestry.world.getProperty(portal.id, "thread_template_id") || "");
    if (templateId === "" || templateId === "REPLACE_AT_BAKE") {
        actor.send("This door is not finished. Nothing is behind it yet.\r\n");
        return;
    }
    var band = {
        min: numberProp(portal.id, "band_min", 1),
        max: numberProp(portal.id, "band_max", 1),
        unravelingBoost: numberProp(portal.id, "unraveling_boost", 0)
    };
    var school = templateId === SCHOOL_TEMPLATE;
    var keyed = heldThreadFor(actor.entityId, templateId);
    if (school && keyword === "hard" && !keyed) {
        actor.send("Carry the thread of The Last Shift to <tw.command>ENTER HARD</tw.command>. <tw.command>ENTER DOOR</tw.command> joins the shared school.\r\n");
        return;
    }
    var mode = keyed && (!school || keyword === "hard") ? "unraveling" : "normal";
    if (mode === "unraveling") {
        actor.send("The thread in your hand goes taut, and the door opens onto something older and much less kind.\r\n");
    }
    var returnRoom = school && actor.roomId === HALL ? SCHOOL_DOOR : actor.roomId;
    var started = startRun(actor, templateId, band, mode, returnRoom, school && mode === "normal");
    if (started && templateId === SCHOOL_TEMPLATE) {
        beginSchoolRun(actor.entityId);
    }
}

/** Walk the hub's Tapestry. frontier.js owns where that lands. */
export function enterHubPortal(actor, portal) {
    if (actor.roomId === HALL && graduated(actor.entityId)) {
        const next = nextChapter(actor.entityId);
        if (next) { enterHunt(actor, next.key); }
        else { actor.send("The street is whole. Choose a hunt with <tw.command>TAPESTRY</tw.command>.\r\n"); }
        return;
    }
    var target = frontierRoomFor(actor.entityId);
    tapestry.world.sendToRoomExcept(actor.roomId, actor.entityId,
        actor.name + " steps into the weave and is gone.\r\n");
    tapestry.world.teleportEntity(actor.entityId, target);
    tapestry.world.sendRoomDescription(actor.entityId);
}

export { findPortalInRoom };
