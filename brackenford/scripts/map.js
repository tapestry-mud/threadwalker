import * as tapestry from "@tapestry/engine";
import { prefix } from "./classes.js";

const stops = ["green","smithy","yard","barn","mill","field","lodge","ford","graves","inn","orchard","market","dance","oak","pines"];
function routes(start) {
    const seen = new Set([start]);
    const queue = [{room:start,steps:[]}];
    const lines = ["<tw.heading>Brackenford   |   From here</tw.heading>"];
    for (let i = 0; i < queue.length; i++) {
        const {room,steps} = queue[i];
        if (stops.includes(room.slice(prefix.length))) {
            lines.push(tapestry.world.getRoomName(room) + " - " + (steps.length ? steps.join(", ") : "here"));
        }
        for (const dir of tapestry.world.getRoomExitsById(room)) {
            const next = tapestry.world.getExitTarget(room,dir);
            if (next && next.startsWith(prefix) && !seen.has(next)) {
                seen.add(next);
                queue.push({room:next,steps:steps.concat(dir)});
            }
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
        actor.send(routes(room).join("\r\n") + "\r\n");
    }
});
