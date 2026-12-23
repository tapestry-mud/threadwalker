import * as tapestry from "@tapestry/engine";
import { prefix } from "./classes.js";

// The guide lists landmarks. A named search can also find any connected room.
const districts = [
    ["Village", ["green","smithy","yard","market","inn","lodge"]],
    ["Festival grounds", ["field","orchard","dance","garden"]],
    ["Across the millstream", ["mill","pond","barn","home"]],
    ["Old forest", ["gate","oak","ford","ridge","pines","snare"]],
    ["Old roads", ["graves","crossing","arch"]]
];
const aliases = {
    inn:["pip","spoon"], green:["merrin"], market:["pella","shop"],
    lodge:["lysa","hunter"], smithy:["garrick"], barn:["father"],
    yard:["dummy"], orchard:["apples","tree"], graves:["marker","cemetery"],
    field:["archery"], ridge:["wolf","windbreak"], oak:["stoat"],
    pines:["greyback"], arch:["keeper","ferry"], snare:["poacher"]
};

function routes(start) {
    const paths = new Map([[start, []]]);
    const queue = [start];
    for (let i = 0; i < queue.length; i++) {
        const room = queue[i];
        for (const dir of tapestry.world.getRoomExitsById(room)) {
            const next = tapestry.world.getExitTarget(room, dir);
            if (!next || !next.startsWith(prefix) || paths.has(next)) { continue; }
            paths.set(next, paths.get(room).concat(dir.toLowerCase()));
            queue.push(next);
        }
    }
    return queue.map(room => ({
        key: room.slice(prefix.length), name: tapestry.world.getRoomName(room), steps: paths.get(room)
    }));
}

function directions(steps, full) {
    if (!steps.length) { return "here"; }
    const runs = [];
    for (const dir of steps) {
        const last = runs[runs.length - 1];
        if (last && last.dir === dir) { last.n++; }
        else { runs.push({ dir, n:1 }); }
    }
    return runs.map(({dir,n}) => {
        if (full) { return dir + (n === 1 ? "" : n === 2 ? " twice" : " " + n + " times"); }
        return (n === 1 ? "" : String(n)) + dir[0].toUpperCase();
    }).join(full ? ", then " : " ");
}

function guide(actor, query) {
    const places = routes(actor.roomId);
    const full = query === "full";
    if (query && !full) {
        const names = p => [p.name.toLowerCase(),p.key,...(aliases[p.key] || [])];
        let matches = places.filter(p => names(p).includes(query));
        if (!matches.length) { matches = places.filter(p => names(p).some(n => n.includes(query))); }
        if (matches.length === 1) {
            const p = matches[0];
            actor.send(p.steps.length
                ? "From " + places[0].name + " to <tw.heading>" + p.name + "</tw.heading>, go " + directions(p.steps,true) + ".\r\n"
                : "You're already at " + p.name + ".\r\n");
        } else {
            actor.send(matches.length ? "Be more specific. " + matches.map(p => p.name).join(", ") + ".\r\n"
                : "No nearby landmark matches. Try <tw.command>MAP</tw.command> or <tw.command>MAP SMITHY</tw.command>.\r\n");
        }
        return;
    }

    const width = Math.min(80,tapestry.ui.width(actor.entityId) || 80);
    const line = content => ({type:"text",content,wrap:true});
    const sections = [{ rows:[
        line("<tw.heading>Brackenford</tw.heading>   |   From " + places[0].name),
        line(full ? "Each route starts here." : "2N E means north twice, then east.  <tw.command>MAP SMITHY</tw.command> for words.")
    ]}];
    for (const [title,keys] of districts) {
        const rows = [line("<tw.heading>" + title + "</tw.heading>")];
        for (const p of places.filter(place => keys.includes(place.key))) {
            const route = directions(p.steps,full);
            if (full || p.name.length + route.length + 9 > width) {
                rows.push(line("  " + p.name + " - " + route));
            } else {
                rows.push({type:"cell",cells:[
                    {content:"  " + p.name,width:p.name.length + 2},
                    {content:"<tw.command>" + route + "</tw.command> ",width:"fill",align:"right"}
                ]});
            }
        }
        if (rows.length > 1) { sections.push({rows}); }
    }
    sections.push({rows:[line("<tw.command>MAP FULL</tw.command> for spoken routes.  <tw.command>MAP LOCAL</tw.command> for nearby paths.")]});
    actor.send("\r\n" + tapestry.ui.panel({forEntity:actor.entityId,sections}) + "\r\n");
}

const preference = "selvedge_minimap";
const hideKey = "minimap_hide_legend";

const drawing = prefix + "sisters-map";
tapestry.interactions.register({
    command: "read", item: drawing, hint: "never",
    handler(actor) {
        tapestry.world.setProperty(actor.entityId,"village_map_opened",true);
    }
});

// Seeing the note is optional. It never determines which routes are available.
function unfold(actor) {
    if (tapestry.world.getProperty(actor.entityId,"village_map_opened")) { return; }
    const map = tapestry.inventory.getContents(actor.entityId).find(item =>
        tapestry.world.getProperty(item.id,"template_id") === drawing);
    if (!map) { return; }
    const note = tapestry.world.getProperty(map.id,"text");
    if (!note) { return; }
    actor.send("You unfold your sister's map.\r\n" + note.trimEnd() + "\r\n\r\n");
    tapestry.world.setProperty(actor.entityId,"village_map_opened",true);
}

const compass = ["    N", "    |", "W --+-- E", "    |", "    S"];
const symbols = ["[*] You", "", "[^] Up", "[v] Down", "[%] Up and down"];
const wideKey = compass.map((line, i) => (line.padEnd(13) + symbols[i]).trimEnd());
const narrowKey = [...compass, "", ...symbols.filter(Boolean)];
const keyWidth = lines => Math.max(...lines.map(line => line.length));

function withLegend(grid, width) {
    const rows = grid.split(/\r?\n/);
    const mapWidth = keyWidth(rows);
    // Lay out plain ASCII first so the color tags never count as columns.
    const wide = mapWidth + 5 + keyWidth(wideKey) < width;
    const column = mapWidth + (wide ? 5 : 2);
    const sidebar = wide ? wideKey : narrowKey;
    if (column + keyWidth(sidebar) >= width) {
        return rows.concat([""], width > keyWidth(wideKey) ? wideKey : narrowKey);
    }
    const height = Math.max(rows.length, sidebar.length);
    const top = Math.floor((height - sidebar.length) / 2);
    const offset = Math.floor((height - rows.length) / 2);
    return Array.from({length: height}, (_, i) => {
        const row = rows[i - offset] || "";
        const key = sidebar[i - top];
        return key ? row.padEnd(column) + key : row;
    });
}

function draw(id, room) {
    const rendered = tapestry.world.renderAreaMap(room, {
        scope: "radius", radius: 3, label: "dot", showCurrent: true
    });
    // Exclude builder footnotes, including internal IDs for overlapping rooms.
    const grid = rendered.split(/\r?\n ! /)[0].trimEnd();
    const rows = tapestry.world.getProperty(id, hideKey)
        ? grid.split(/\r?\n/) : withLegend(grid, tapestry.ui.width(id) || 80);
    const diagram = rows.join("\r\n")
        .replace(/\[\*\]/g, "<tw.gift>[*]</tw.gift>")
        .replace(/\[[v^%]\]/g, "<tw.command>$&</tw.command>")
        .replace(/[NEWS]/g, "<tw.heading>$&</tw.heading>");
    tapestry.world.sendVisual(id, "\r\n" + diagram + "\r\n\r\n");
}

function enabled(id) {
    return tapestry.world.getProperty(id, preference) === true;
}

function setMinimap(actor, on) {
    if (on) { unfold(actor); }
    tapestry.world.setProperty(actor.entityId, preference, on);
    actor.send(on ? "Minimap on. <tw.command>MINIMAP LEGEND</tw.command> toggles the key. <tw.command>MAP OFF</tw.command> hides the map.\r\n" : "Minimap off.\r\n");
    if (on && actor.roomId) { draw(actor.entityId, actor.roomId); }
}

tapestry.events.on("room.described", function (evt) {
    if (evt.sourceEntityId && evt.roomId && enabled(evt.sourceEntityId)) {
        draw(evt.sourceEntityId, evt.roomId);
    }
});

tapestry.commands.register({
    name: "minimap",
    roles: ["player"],
    args: { value: { type: "text", required: false } },
    handler: function (actor, resolved) {
        const value = String(resolved.value || "").trim().toLowerCase();
        if (["legend", "legend on", "legend off"].includes(value)) {
            const id = actor.entityId;
            const show = value === "legend" ? !!tapestry.world.getProperty(id, hideKey) : value === "legend on";
            tapestry.world.setProperty(id, hideKey, !show);
            actor.send("Compass and legend " + (show ? "on" : "off") + ".\r\n");
            if (actor.roomId && enabled(id)) { draw(id, actor.roomId); }
            return;
        }
        if (value && value !== "on" && value !== "off") {
            actor.send("Use <tw.command>MINIMAP ON</tw.command>, <tw.command>MINIMAP OFF</tw.command> or <tw.command>MINIMAP LEGEND</tw.command>.\r\n");
            return;
        }
        setMinimap(actor, value ? value === "on" : !enabled(actor.entityId));
    }
});

tapestry.commands.register({
    name: "map",
    roles: ["player"],
    args: { view: { type: "text", required: false } },
    handler: function (actor, resolved) {
        if (!actor.roomId) { return; }
        const view = String(resolved.view || "").trim().toLowerCase();
        if (view === "on" || view === "off") { setMinimap(actor, view === "on"); }
        else if (view === "local") {
            unfold(actor);
            actor.send(tapestry.world.getRoomName(actor.roomId) + "\r\n");
            draw(actor.entityId, actor.roomId);
        } else {
            unfold(actor);
            guide(actor, view);
        }
    }
});
