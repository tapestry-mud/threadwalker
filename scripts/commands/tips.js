import * as tapestry from "@tapestry/engine";
import { graduated } from "../frontier.js";

const intro = "<tw.command>TIPS NEXT</tw.command> for another tip. <tw.command>TIPS OFF</tw.command> to stop. <tw.command>TIPS ON</tw.command> to resume.";
const tips = [
    "<tw.command>HELP</tw.command> lists topics. Try <tw.command>HELP SAY</tw.command> or <tw.command>COMMANDS</tw.command>.",
    "<tw.command>SAY HELLO</tw.command> speaks to this room. A shortcut is <tw.command>' hello</tw.command>.",
    "<tw.command>WHO</tw.command> lists players. <tw.command>GOSSIP HELLO</tw.command> reaches the whole world.",
    "<tw.command>LOOK</tw.command> shows the room. <tw.command>LOOK GUIDE</tw.command> shows what the guide wears.",
    "<tw.command>MAP</tw.command> gives directions. <tw.command>MINIMAP</tw.command> toggles a diagram under each room.",
    "<tw.command>INVENTORY</tw.command> lists what you carry. <tw.command>EQUIPMENT</tw.command> shows what you wear.",
    "<tw.command>SAY NEXT</tw.command> asks the Academy guide. <tw.command>HELP COUNTERS</tw.command> explains timing.",
    "<tw.command>GET ALL FROM CORPSE</tw.command> first. <tw.command>SAC CORPSE</tw.command> destroys what remains.",
    "<tw.command>AUTOLOOT ON</tw.command> takes solo loot. <tw.command>AUTOSAC ON</tw.command> trades empty kills for gold.",
    "At a shop, <tw.command>LIST</tw.command> shows stock. <tw.command>SELL</tw.command> alone shows offers for your gear.",
    "<tw.command>QUESTS</tw.command> opens your journal. Ask Nell at the Crooked Needle for work.",
    "<tw.command>TAPESTRY</tw.command> lists adventures. <tw.command>HELP SHIFT</tw.command> explains the first hunt."
];

// Game ticks are 100 ms. Keep timers in memory and only persist player choices
// and progress. A delayed tip never creates a backlog of missed reminders.
const interval = 3000;
const quiet = 300;
const due = new Map();

function enabled(id) {
    const setting = tapestry.world.getProperty(id, "academy_tips");
    return setting == null ? !graduated(id) : setting === true;
}

function nextTip(id) {
    const index = Number(tapestry.world.getProperty(id, "academy_tip_index")) || 0;
    const message = index > 0 && index <= tips.length ? tips[index - 1] : intro;
    tapestry.world.sendPrivate(id, "<tw.heading>[Tip]</tw.heading> " + message + "\r\n");
    tapestry.world.setProperty(id, "academy_tip_index", index >= tips.length ? 1 : index + 1);
    if (enabled(id)) { due.set(id, tapestry.world.getCurrentTick() + interval); }
}

function busy(id) {
    return tapestry.cutscene.isActive(id) || tapestry.combat.isInCombat(id) ||
        tapestry.rest.getRestState(id) === "sleeping";
}

export function beginTips(id) {
    if (!enabled(id)) { return; }
    const first = !tapestry.world.getProperty(id, "academy_tip_index");
    if (first && !busy(id)) { nextTip(id); }
    else { due.set(id, tapestry.world.getCurrentTick() + (first ? 1 : interval)); }
}

tapestry.schedule.every(50, function () {
    const now = tapestry.world.getCurrentTick();
    for (const [id, tick] of due) {
        if (now < tick) { continue; }
        if (!tapestry.world.getEntityRoomId(id) || !enabled(id)) { due.delete(id); continue; }
        if (!busy(id)) { nextTip(id); }
    }
});

function pause(id) {
    if (due.has(id)) { due.set(id, Math.max(due.get(id), tapestry.world.getCurrentTick() + quiet)); }
}

tapestry.events.on("communication.message", function (evt) {
    const data = evt.data || {};
    if (data.channel === "say" && data.roomId) {
        for (const player of tapestry.world.getEntitiesInRoom(data.roomId, "player")) { pause(player.id); }
    } else if (evt.sourceEntityId) {
        const id = evt.sourceEntityId;
        if (data.command === "tell" || data.command === "reply") {
            pause(id);
            pause(tapestry.world.getProperty(id, data.command === "tell" ? "last_tell_to" : "last_tell_from"));
        } else if (data.command === "gossip" || data.command === "gtell") { pause(id); }
    }
});

tapestry.events.on("player.logout", evt => due.delete(evt.sourceEntityId));
tapestry.events.on("academy.graduated", function (evt) {
    due.delete(evt.data.entityId);
    tapestry.world.setProperty(evt.data.entityId, "academy_tips", false);
});

tapestry.commands.register({
    name: "tips",
    roles: ["player"],
    args: { option: { type: "keyword", required: false } },
    handler: function (actor, resolved) {
        const id = actor.entityId;
        const option = String(resolved.option || "").toLowerCase();
        if (option === "next") { nextTip(id); return; }
        if (option === "on" || option === "off") {
            const on = option === "on";
            tapestry.world.setProperty(id, "academy_tips", on);
            if (on) { due.set(id, tapestry.world.getCurrentTick() + interval); }
            else { due.delete(id); }
        }
        if (!tapestry.world.getProperty(id, "academy_tip_index")) {
            tapestry.world.setProperty(id, "academy_tip_index", 1);
        }
        actor.send("Automatic tips are " + (enabled(id) ? "on" : "off") + ".\r\n" + intro + "\r\n");
    }
});
