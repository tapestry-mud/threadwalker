import * as tapestry from "@tapestry/engine";
import { prefix, cmd, say } from "../classes.js";

tapestry.mobs.registerScript(prefix + "merrin", {
    onSay(mob, player, text) {
        if (/^(hello|hi|next)$/i.test(text.trim())) {
            say(player.entityId, "Merrin shifts along the bench. 'Sit a minute? I've got an apple here the size of a turnip.' " + cmd("share apple") + ".");
        }
    }
});
