import * as tapestry from "@tapestry/engine";
import { chapterHere, address } from "../hunts/route.js";
import { SCHOOL_TEMPLATE, HALL, ACADEMY, SCHOOL_DOOR, SQUARE } from "../frontier.js";

// Search only inside the current destination, using the actual exit graph.
const town = "tapestry-mud-threadwalker:";
const stops = [SQUARE, HALL, ACADEMY, town + "needle", town + "market", town + "smithy"];

function inTown(room) {
    return room.indexOf(town) === 0 && room !== SCHOOL_DOOR;
}

// Follow real exits, including the detours that a compass bearing misses.
function routes(start, prefix, hunt) {
    var seen = {};
    var queue = [{ room: start, steps: [] }];
    seen[start] = true;
    var lines = [];
    for (var i = 0; i < queue.length; i++) {
        var current = queue[i];
        var name = tapestry.world.getRoomName(current.room);
        var label = current.room === prefix + "entry" ? "Entrance" : name;
        if (hunt) {
            if (current.room === address(hunt, "lair")) { label = "Boss: " + hunt.target; }
            if (current.room === address(hunt, "relay")) { label = "Cord: " + hunt.lever; }
            if (current.room === address(hunt, "arsenal")) { label = hunt.weapon; }
            if (current.room === address(hunt, "side")) { label = "Gear: " + hunt.kit; }
        }
        const landmark = hunt
            ? ["entry", "side", "relay", "lair", "arsenal"].includes(current.room.slice(prefix.length))
            : prefix ? ["Shift Bell", "Cutting Room", "Entrance"].includes(label) : stops.includes(current.room);
        if (landmark) {
            var route = current.steps.length ? "<tw.command>" + current.steps.join("</tw.command>, then <tw.command>") + "</tw.command>" : "here";
            lines.push(label + " - " + route + ".");
            if (lines.length === (hunt ? 5 : prefix ? 3 : stops.length)) { break; }
        }
        var exits = tapestry.world.getRoomExitsById(current.room);
        for (var j = 0; j < exits.length; j++) {
            var next = tapestry.world.getExitTarget(current.room, exits[j]);
            if (!next || seen[next] || (prefix ? next.indexOf(prefix) !== 0 : !inTown(next))) { continue; }
            seen[next] = true;
            queue.push({ room: next, steps: current.steps.concat([exits[j]]) });
        }
    }
    return lines;
}

const preference = "selvedge_minimap";

function draw(id, room, legend) {
    const rendered = tapestry.world.renderAreaMap(room, {
        scope: "radius", radius: 3, label: "dot", showCurrent: true
    });
    // Exclude builder footnotes, including internal IDs for overlapping rooms.
    const grid = rendered.split(/\r?\n ! /)[0].trimEnd();
    const key = legend ? "[*] You   [^] Up   [v] Down   [%] Both   North is up.\r\n" : "";
    tapestry.world.sendVisual(id, grid + "\r\n" + key);
}

function enabled(id) {
    return tapestry.world.getProperty(id, preference) === true;
}

function setMinimap(actor, on) {
    tapestry.world.setProperty(actor.entityId, preference, on);
    actor.send(on ? "Minimap on. <tw.command>MAP OFF</tw.command> hides it.\r\n" : "Minimap off.\r\n");
    if (on && actor.roomId) { draw(actor.entityId, actor.roomId, true); }
}

tapestry.events.on("room.described", function (evt) {
    if (evt.sourceEntityId && evt.roomId && enabled(evt.sourceEntityId)) {
        draw(evt.sourceEntityId, evt.roomId, false);
    }
});

tapestry.commands.register({
    name: "minimap",
    roles: ["player"],
    args: { value: { type: "keyword", required: false } },
    handler: function (actor, resolved) {
        const value = String(resolved.value || "").toLowerCase();
        if (value && value !== "on" && value !== "off") {
            actor.send("Use <tw.command>MINIMAP ON</tw.command> or <tw.command>MINIMAP OFF</tw.command>.\r\n");
            return;
        }
        setMinimap(actor, value ? value === "on" : !enabled(actor.entityId));
    }
});

tapestry.commands.register({
    name: "map",
    roles: ["player"],
    args: { view: { type: "keyword", required: false } },
    handler: function (actor, resolved) {
        var room = actor.roomId;
        if (!room) { return; }
        if (resolved.view) {
            const view = String(resolved.view).toLowerCase();
            if (view === "on" || view === "off") {
                setMinimap(actor, view === "on");
            } else if (view === "local") {
                actor.send(tapestry.world.getRoomName(room) + "\r\n");
                draw(actor.entityId, room, true);
            } else {
                actor.send("Use <tw.command>MAP</tw.command>, <tw.command>MAP LOCAL</tw.command>, <tw.command>MAP ON</tw.command> or <tw.command>MAP OFF</tw.command>.\r\n");
            }
            return;
        }
        var lines = ["You are in " + tapestry.world.getRoomName(room) + "."];
        var exits = tapestry.world.getRoomExitsById(room);
        for (var i = 0; i < exits.length; i++) {
            var target = tapestry.world.getExitTarget(room, exits[i]);
            if (target) { lines.push(exits[i] + " to " + tapestry.world.getRoomName(target) + "."); }
        }
        var run = String(tapestry.world.getProperty(actor.entityId, "oracle_active_run") || "").split("|")[0];
        const hunt = chapterHere(room);
        if (hunt) {
            lines = lines.concat(routes(room, address(hunt, ""), hunt));
            lines.push("<tw.command>CHRONICLE</tw.command> lists the tells. <tw.command>LEAVE</tw.command> returns to the Hall.");
        } else if (run && room.indexOf("oracle-run:" + run + "-") === 0 &&
            tapestry.world.getProperty(actor.entityId, "oracle_run_template") === SCHOOL_TEMPLATE) {
            lines = lines.concat(routes(room, "oracle-run:" + run + "-"));
        } else if (inTown(room)) {
            lines = lines.concat(routes(room, null));
        }
        if (room === SQUARE) {
            lines.push("Go <tw.command>WEST</tw.command> for work or <tw.command>NORTH</tw.command> for the Tapestry.");
        } else if (room === town + "market" || room === town + "smithy") {
            lines.push("<tw.command>LIST</tw.command> for stock. <tw.command>SELL</tw.command> for offers on your gear.");
        } else if (room === town + "needle") {
            lines.push("<tw.command>SAY WORK</tw.command> to ask Nell about the notice.");
        } else if (room === town + "archives") {
            lines.push("<tw.command>READ REGISTER</tw.command> to research the school.");
        } else if (room === town + "hub-trophy-nook") {
            lines.push("<tw.command>READ PLAQUE</tw.command> for the exhibit.");
        } else if (room === ACADEMY) {
            lines.push("<tw.command>ATTACK DUMMY</tw.command> for counter practice. <tw.command>SAY NEXT</tw.command> for directions.");
        } else if (room === SCHOOL_DOOR) {
            lines.push("<tw.command>ENTER DOOR</tw.command> joins the shared school. Carry its thread and <tw.command>ENTER HARD</tw.command> for the private Unraveling.");
        } else if (room === HALL) {
            lines.push("<tw.command>TAPESTRY</tw.command> lists shared hunts. <tw.command>TAPESTRY</tw.command> for details.");
        }
        actor.send(lines.join("\r\n") + "\r\n");
    }
});
