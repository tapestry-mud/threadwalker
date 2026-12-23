import * as tapestry from "@tapestry/engine";
import * as oracle from "@tapestry/oracle";
import { SCHOOL_TEMPLATE } from "../frontier.js";

// One ringing per incoming blow. The keeper and cutter may be found in either order.
var shifts = {};
tapestry.events.on("thread.shared.opened", function (evt) {
    var d = evt.data;
    if (d.templateId === SCHOOL_TEMPLATE) { shifts[d.areaId] = {}; }
});
tapestry.events.on("thread.shared.unsealed", function (evt) {
    var d = evt.data;
    var shift = shifts[d.areaId];
    if (!shift) { return; }
    shift.bell = d.roomId;
    if (tapestry.world.sendToArea) {
        tapestry.world.sendToArea(d.areaId,
            "Three quick taps, then silence. The bell keeper has fallen. The cutting room is open.\r\n", [shift.bell]);
    }
    tapestry.world.sendToRoom(d.roomId,
        "The hammer is yours. Go <tw.command>SOUTH</tw.command>, <tw.command>EAST</tw.command>, <tw.command>SOUTH</tw.command>, <tw.command>SOUTH</tw.command> to face the cutter.\r\n" +
        "Or stay here while a friend fights. <tw.command>RING BELL</tw.command> each time the bell hums to extend one opening.\r\n");
});
tapestry.events.on("thread.boss.spawned", function (evt) {
    var d = evt.data;
    var shift = shifts[d.areaId];
    if (!shift) { return; }
    shift.boss = d.bossId;
    shift.lair = d.roomId;
    if (shift.bell) {
        tapestry.world.sendToRoom(shift.bell, "You hear shears open in the cutting room. Wait for the bell to hum.\r\n");
    }
});
// Stretch narration emits several telegraph events. Cue the helper only
// on the first one. The engine owns the actual deadline and deduplication.
tapestry.events.on("combat.swell.telegraph", function (evt) {
    if (!evt.data || !evt.data.firstBeat) { return; }
    var ids = Object.keys(shifts);
    for (var i = 0; i < ids.length; i++) {
        var shift = shifts[ids[i]];
        if (!shift.boss || shift.boss !== evt.sourceEntityId) { continue; }
        var target = tapestry.world.getEntity(evt.data.targetId);
        var name = target ? target.name : "a fighter";
        if (shift.bell) {
            tapestry.world.sendToRoom(shift.bell, "The bell hums. The cutter aims at " + name + ". <tw.command>RING BELL</tw.command> now!\r\n");
        }
        tapestry.world.sendToRoomExcept(shift.lair, evt.data.targetId,
            "The cutter turns the shears on " + name + ". Only " + name + " can counter this blow.\r\n");
        return;
    }
});

tapestry.commands.register({
    name: "ring",
    roles: ["player"],
    args: { target: { type: "keyword", required: false } },
    handler: function (actor, args) {
        var run = String(tapestry.world.getProperty(actor.entityId, "oracle_active_run") || "").split("|")[0];
        var shift = shifts[run];
        if (!shift || actor.roomId !== shift.bell || (args.target && String(args.target).toLowerCase() !== "bell")) {
            actor.send("Only the keeper's hammer can ring the Shift Bell. Defeat the bell keeper first.\r\n");
            return;
        }
        if (!shift.boss || !tapestry.combat.tryExtendWindow ||
            !tapestry.combat.tryExtendWindow(shift.boss, 20)) {
            actor.send("Wait for the next hum. The bell can answer each blow only once.\r\n");
            return;
        }
        oracle.creditPublicSupport(run, actor.entityId, actor.roomId);
        tapestry.world.sendToArea(run,
            "A deep bell note rolls through the mill. The snap of the shears slows.\r\n", [shift.bell, shift.lair]);
        tapestry.world.sendToRoom(shift.bell, "The hammer strikes true. This opening lasts two seconds longer. Listen for the next hum.\r\n");
        tapestry.world.sendToRoom(shift.lair, actor.name + " rings the Shift Bell. Two extra seconds to counter this blow.\r\n");
    }
});
