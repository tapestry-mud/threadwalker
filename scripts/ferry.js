import * as tapestry from "@tapestry/engine";
import { prefix } from "./classes.js";

// The crossing is shared. The encounter pays out one physical drop, and each
// companion already on the stand stage can remember the fight independently.
tapestry.events.on("combat.kill.credit", evt => {
    const { playerId, roomId, templateId } = evt.data;
    if (templateId !== prefix + "keeper" || roomId !== prefix + "arch" ||
        tapestry.world.getEntityRoomId(playerId) !== roomId) { return; }
    tapestry.quests.recordMilestone(playerId,prefix + "first-echo","keeper");
});

// The old ferry signal buys a companion time on this blow only.
let windup = null;
tapestry.events.on("combat.swell.telegraph", evt => {
    if (!evt.data.firstBeat || evt.roomId !== prefix + "arch" ||
        tapestry.world.getProperty(evt.sourceEntityId,"template_id") !== prefix + "keeper") { return; }
    const target = tapestry.world.getEntity(evt.data.targetId);
    if (!target) { return; }
    windup = { boss:evt.sourceEntityId, target:evt.data.targetId };
    tapestry.world.sendToRoomExcept(evt.roomId,windup.target,
        "The keeper turns on " + target.name + ". <tw.command>KNOCK</tw.command> on the rail to distract him.\r\n");
});

for (const event of ["combat.swell.abandoned","mob.killed"]) {
    tapestry.events.on(event, evt => {
        if (windup && (evt.sourceEntityId === windup.boss || evt.targetEntityId === windup.boss)) { windup = null; }
    });
}

tapestry.interactions.register({
    // The telegraph, not LOOK, tells companions when to use the rail.
    verb:"knock", room:prefix + "arch", pace:"free", hint:"never",
    handler(actor) {
        if (!windup ||
            tapestry.world.getEntityRoomId(windup.target) !== actor.roomId ||
            tapestry.world.getEntityRoomId(windup.boss) !== actor.roomId) {
            actor.send("Wait for the keeper to turn on a companion at the Ferry Arch.\r\n");
            return;
        }
        if (actor.entityId === windup.target) {
            actor.send("He's watching you. Leave the rail to someone else.\r\n");
            return;
        }
        if (!tapestry.combat.tryExtendWindow(windup.boss,20)) {
            actor.send("Wait for the next swing.\r\n");
            return;
        }
        tapestry.world.sendToRoom(actor.roomId,actor.name +
            " drums three quick knocks and one slow one. The keeper turns toward the river. Two more seconds!\r\n");
    }
});
