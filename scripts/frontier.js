import * as tapestry from "@tapestry/engine";

// Progress chooses the next door. School completion permanently changes the recall point.
export var SQUARE = "tapestry-mud-threadwalker:hub-entry";
export var HALL = "tapestry-mud-threadwalker:hub-tapestry-hall";
export var SCHOOL_DOOR = "tapestry-mud-threadwalker:corridor-school";
export var ACADEMY = "tapestry-mud-threadwalker:corridor-hall";
export var SCHOOL_TEMPLATE = "oracle-week-1352964";

var CORRIDOR_ORDER = [
    { templateId: SCHOOL_TEMPLATE, roomId: SCHOOL_DOOR }
];

function earnedThreads(entityId) {
    var raw = tapestry.world.getProperty(entityId, "threads_earned") || "[]";
    try {
        var parsed = JSON.parse(String(raw));
        if (Array.isArray(parsed)) {
            return parsed;
        }
    } catch (err) {
        // graceful: a corrupt list reads as none earned, which lands the player at
        // school - the safe direction, and self-correcting on their next clear.
    }
    return [];
}

export function frontierRoomFor(entityId) {
    var earned = earnedThreads(entityId);
    for (var i = 0; i < CORRIDOR_ORDER.length; i++) {
        var row = CORRIDOR_ORDER[i];
        if (earned.indexOf(row.templateId) === -1) {
            return row.roomId;
        }
    }
    return ACADEMY;
}

export function graduated(entityId) {
    return earnedThreads(entityId).indexOf(SCHOOL_TEMPLATE) !== -1;
}

export function syncRecall(entityId) {
    if (entityId) {
        var home = graduated(entityId) ? SQUARE : ACADEMY;
        tapestry.world.setProperty(entityId, "recall_room_id", home);
    }
}

tapestry.events.on("thread.earned", function (evt) {
    try {
        var data = evt && evt.data;
        if (data && data.entityId && data.templateId === SCHOOL_TEMPLATE) {
            const graduating = tapestry.world.getProperty(data.entityId, "recall_room_id") !== SQUARE;
            tapestry.world.setProperty(data.entityId, "recall_room_id", SQUARE);
            if (graduating) { tapestry.events.publish("academy.graduated", { entityId: data.entityId }); }
            // Oracle grants the thread before it teleports and renders the door.
            var handle = tapestry.schedule.every(1, function () {
                tapestry.schedule.cancel(handle);
                if (graduating) {
                    tapestry.world.send(data.entityId, "A mark like a brass needle glows on your palm. You've graduated. <tw.command>RECALL</tw.command> now takes you to Waystone Square.\r\n");
                }
                tapestry.world.send(data.entityId,
                    "The Last Shift is complete. The thread tugs toward the sound of a hammer.\r\n" +
                    "At Tapestry Hall, <tw.command>ENTER FORGE</tw.command> follows it. <tw.command>TAPESTRY</tw.command> lists the hunts.\r\n" +
                    "After returning to the door, go <tw.command>UP</tw.command> and <tw.command>SAY NEXT</tw.command> to hear what the guide knows. Type <tw.command>INVENTORY</tw.command> to check your rewards.\r\n" +
                    "At the door, <tw.command>ENTER DOOR</tw.command> joins the shared school. <tw.command>ENTER HARD</tw.command> starts the private Unraveling.\r\n");
            });
        }
    } catch (err) {
        // graceful: never throw into the engine loop.
    }
});
