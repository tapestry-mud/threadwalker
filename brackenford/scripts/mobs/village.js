import * as tapestry from "@tapestry/engine";
import { prefix, cmd, say, accept } from "../classes.js";

// The five errands live in quests/errands. Each one is a folder: the offer, the fetch,
// the delivery and the reward are all in its quest.yaml, with no script behind them.

for (const who of ["father","garrick","lysa","merrin","pip","miller"]) {
    tapestry.mobs.registerScript(prefix + who, {
        onSay(mob,player,text) {
            const id = player.entityId;
            const words = text.trim().toLowerCase();
            const choice = /^accept (fighter|hunter|scholar)$/.exec(words);
            if (choice) { accept(id,tapestry.world.getEntityRoomId(id),choice[1]); return; }
            if (who === "miller" && words === "work") {
                say(id,"'Talk to Garrick at the smithy or your father at the barn.'");
            }
            if (who === "merrin" && /^(hello|hi|next)$/.test(words)) {
                say(id,"Merrin cuts off a slice for you. 'Your father's after you. If you're after someone else, Garrick's just east.' " + cmd("map") + " or " + cmd("say work") + ".");
            }
        }
    });
}
