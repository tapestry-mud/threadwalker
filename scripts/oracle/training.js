import * as tapestry from "@tapestry/engine";

// The player is the source of a finished drill. The partner is the target.
tapestry.events.on("combat.drill.finished", function (evt) {
    if (evt.data.templateId !== "tapestry-mud-threadwalker:practice-dummy") { return; }
    var id = evt.sourceEntityId;
    if (evt.data.success) {
        var kick = tapestry.abilities.getProficiency(id, "kick");
        if (kick > 0 && kick < 60) {
            tapestry.abilities.setProficiency(id, "kick", 60);
            tapestry.world.send(id, "The guide adjusts your footing. Kick proficiency rises to 60%.\r\n");
        }
        tapestry.world.send(id, "The guide resets the spring. <tw.command>ATTACK DUMMY</tw.command> to go again, or go <tw.command>DOWN</tw.command> and <tw.command>ENTER DOOR</tw.command> to face the bell keeper.\r\n");
    } else {
        tapestry.world.send(id, "The guide resets the spring. <tw.command>ATTACK DUMMY</tw.command> to try again. <tw.command>HELP COUNTERS</tw.command> explains the timing.\r\n");
    }
});
