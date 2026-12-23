import { chapterHere, address } from "./route.js";
import * as tapestry from "@tapestry/engine";

tapestry.commands.register({
    name: "sever",
    roles: ["player"],
    pace: "battle",
    args: {},
    handler: function (actor) {
        actor.send("Wait for an opening against a false signature or a violet tether.\r\n");
    }
});

// Rotate the Echo's pair of possible attacks only after the locked beat resolves.
tapestry.events.on("combat.swell.resolve", function (evt) {
    const ch = chapterHere(evt.roomId);
    if (!ch || !ch.repertoire) { return; }
    const id = evt.sourceEntityId;
    if (tapestry.world.getProperty(id, "template_id") !== address(ch, ch.target.toLowerCase())) { return; }
    const repertoire = ch.repertoire;
    const first = tapestry.world.getProperty(id, "swell_line1_id");
    const index = repertoire.findIndex(line => line[0] === first);
    for (let n = 1; n <= 2; n++) {
        const [line, counter, tell] = repertoire[(index + n) % repertoire.length];
        const prefix = "swell_line" + n;
        tapestry.world.setProperty(id, prefix + "_id", line);
        tapestry.world.setProperty(id, prefix + "_counter", counter);
        tapestry.world.setProperty(id, prefix + "_tell_shape", tell);
    }
});
