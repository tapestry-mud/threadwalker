import * as tapestry from "@tapestry/engine";
import { prefix, cmd, say } from "../classes.js";

// Errands live in quests/errands and apprenticeships in quests/trades. The words a
// villager answers to (WORK, WHEEL, ACCEPT FIGHTER) are declared there, not here.
// What is left is small talk.

for (const who of ["merrin","miller"]) {
    tapestry.mobs.registerScript(prefix + who, {
        onSay(mob,player,text) {
            const id = player.entityId;
            const words = text.trim().toLowerCase();
            if (who === "miller" && words === "work") {
                say(id,"'Talk to Garrick at the smithy or your father at the barn.'");
            }
            if (who === "merrin" && /^(hello|hi|next)$/.test(words)) {
                say(id,"Merrin cuts off a slice for you. 'Your father's after you. If you're after someone else, Garrick's just east.' " + cmd("map") + " or " + cmd("say work") + ".");
            }
        }
    });
}
