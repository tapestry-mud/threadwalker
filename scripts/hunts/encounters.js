import * as tapestry from "@tapestry/engine";
import { chapters } from "./chapters.js";
import { address, chapterHere, command, journal, nextHunt, ending } from "./route.js";
import { HALL } from "../frontier.js";

function bossTemplate(ch) {
    return address(ch, ch.target.toLowerCase());
}

// Roll once per living boss. Looking, reconnecting and entering never reroll.
tapestry.events.on("mob.spawn", function (evt) {
    const ch = chapterHere(evt.roomId);
    if (!ch || tapestry.world.getProperty(evt.sourceEntityId, "template_id") !== bossTemplate(ch)) { return; }
    if (Math.random() < 0.01) {
        const item = tapestry.items.spawnToInventory(address(ch, ch.relic), evt.sourceEntityId);
        if (item) { tapestry.equipment.equip(evt.sourceEntityId, item.id, ch.slot); }
    }
    if (Math.random() < 0.30) {
        tapestry.items.spawnToInventory("tapestry-mud-threadwalker:" + ch.manual + "-folio", evt.sourceEntityId);
    }
    tapestry.world.sendToArea("tw-" + ch.key, ch.boss + " is back on watch.\r\n", []);
});

// A white cord connects a remote helper to this particular fight. The engine
// limits extensions to one per blow, including during the wind-up.
const fights = new Map();
tapestry.events.on("combat.swell.telegraph", function (evt) {
    if (!evt.data.firstBeat) { return; }
    const ch = chapterHere(evt.roomId);
    if (!ch || evt.roomId !== address(ch, "lair")) { return; }
    const target = tapestry.world.getEntity(evt.data.targetId);
    if (!target) { return; }
    const prior = fights.get(ch.key);
    if (!prior || prior.boss !== evt.sourceEntityId) {
        fights.set(ch.key, { boss: evt.sourceEntityId, helpers: new Set() });
    }
    tapestry.world.sendToRoom(address(ch, "relay"), ch.sound + " " + command("tug") + " now for " + target.name + "!\r\n");
    tapestry.world.sendToRoomExcept(evt.roomId, evt.data.targetId,
        ch.boss + " turns on " + target.name + ". Only " + target.name + " can counter.\r\n");
});

tapestry.events.on("combat.swell.abandoned", function (evt) {
    // A retarget releases the old prompt but the party is still fighting.
    if (tapestry.combat.isInCombat(evt.sourceEntityId)) { return; }
    for (const [key, fight] of fights) {
        if (fight.boss === evt.sourceEntityId) { fights.delete(key); }
    }
});

tapestry.commands.register({
    name: "tug",
    roles: ["player"],
    args: {},
    handler: function (actor) {
        const ch = chapterHere(actor.roomId);
        if (!ch || actor.roomId !== address(ch, "relay")) {
            actor.send("Find the white cord on a side trail. " + command("map") + " shows the route.\r\n");
            return;
        }
        const fight = fights.get(ch.key);
        if (!fight) {
            actor.send("<tw.weave>The cord plays back a memory.</tw.weave> " + ch.glimpse + "\r\n");
            return;
        }
        if (!tapestry.combat.tryExtendWindow(fight.boss, 20)) {
            actor.send("Wait for a fresh signal. One pull per blow.\r\n");
            return;
        }
        fight.helpers.add(actor.entityId);
        actor.send("The cord bites your palm. Stay here to catch the memory.\r\n");
        tapestry.world.sendToRoom(address(ch, "lair"),
            actor.name + " pulls the " + ch.lever + ". The opening lasts two seconds longer.\r\n");
    }
});

function remember(id, ch) {
    const seen = journal(id);
    if (seen.includes(ch.key)) { return; }
    seen.push(ch.key);
    tapestry.world.setProperty(id, "selvedge_chapters", seen.join(","));
    tapestry.progression.grant(id, ch.xp, "combat", "memory");
    const lines = ["<tw.weave>" + ch.title + "   +" + ch.xp + " experience</tw.weave>", ch.story];
    if (chapters.every(row => seen.includes(row.key))) { lines.push("", ending); }
    lines.push(nextHunt(id));
    tapestry.world.send(id, lines.join("\r\n") + "\r\n");
}

// Capture combatants before combat teardown. Spectators get no credit.
// Group members in the room share credit just as they share ordinary kill XP.
tapestry.events.on("mob.killed", function (evt) {
    const ch = chapterHere(evt.roomId);
    if (!ch || evt.data.templateId !== bossTemplate(ch)) { return; }
    const present = tapestry.world.getEntitiesInRoom(evt.roomId, "player");
    const active = new Set(tapestry.combat.getCombatants(evt.targetEntityId) || []);
    active.add(evt.sourceEntityId);
    const group = id => tapestry.world.getProperty(id, "group_id");
    const groups = present.filter(p => active.has(p.id)).map(p => group(p.id)).filter(Boolean);
    const credited = new Set(present.filter(p => active.has(p.id) || groups.includes(group(p.id))).map(p => p.id));
    const fight = fights.get(ch.key);
    fights.delete(ch.key);
    if (fight && fight.boss === evt.targetEntityId) {
        for (const id of fight.helpers) {
            if (tapestry.world.getEntityRoomId(id) === address(ch, "relay")) { credited.add(id); }
        }
    }
    for (const id of credited) { remember(id, ch); }
});

tapestry.events.on("mob.death", function (evt) {
    const d = evt.data;
    const ch = chapterHere(d.roomId);
    if (!ch || d.templateId !== bossTemplate(ch)) { return; }
    const loot = tapestry.inventory.getContents(d.corpseId) || [];
    const templates = loot.map(item => tapestry.world.getProperty(item.id, "template_id"));
    const relic = templates.includes(address(ch, ch.relic));
    const lines = [];
    if (templates.includes("tapestry-mud-threadwalker:" + ch.manual + "-folio")) {
        lines.push("A field manual on " + ch.manual + " slips from a pocket.");
    }
    if (relic) { lines.unshift("<tw.discovery>" + ch.artifact + "!</tw.discovery>"); }
    if (lines.length) { tapestry.world.sendToRoom(d.roomId, lines.join("\r\n") + "\r\n"); }
});

function clearHuntReturn(evt) {
    const id = (evt.data && evt.data.entityId) || evt.sourceEntityId;
    if (id && tapestry.returnaddress.get(id) === HALL && !tapestry.world.getProperty(id, "oracle_active_run")) {
        tapestry.returnaddress.clear(id);
    }
}
tapestry.events.on("player.teleported", clearHuntReturn);
tapestry.events.on("player.death", clearHuntReturn);
