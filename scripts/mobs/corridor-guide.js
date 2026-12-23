import * as tapestry from "@tapestry/engine";
import { frontierRoomFor } from "../frontier.js";
import { nextHunt } from "../hunts/route.js";

// SAY already colors a whole speech. Send the guide's reply directly
// so only the player's next command is highlighted.
function advise(player, words) {
    tapestry.world.send(player.entityId, "The guide says, '" + words + "'\r\n");
}

tapestry.mobs.registerScript("tapestry-mud-threadwalker:corridor-guide", {
    onSay: function (mob, player, text) {
        try {
            var lower = String(text || "").toLowerCase();
            if (lower.trim() === "practice") {
                tapestry.world.send(player.entityId, "The guide points to the wooden figure. '<tw.command>ATTACK DUMMY</tw.command>. When the opening comes, type the counter itself.'\r\n");
                return;
            }
            if (/\b(where|far|progress|next|frontier|lost)\b/.test(lower)) {
                var room = frontierRoomFor(player.entityId);
                var here;
                if (room === "tapestry-mud-threadwalker:corridor-hall") {
                    var skill = tapestry.abilities.getProficiency(player.entityId, "kick");
                    var lesson = skill > 0 && skill < 60 ? "<tw.command>ATTACK DUMMY</tw.command> to improve your Kick.\r\n" : "";
                    tapestry.world.send(player.entityId,
                        "The guide taps the head of her hammer three times. A fourth knock answers from inside the handle.\r\n" +
                        "'That was our signal,' she says. 'I held the door when the Weaver ran. I never heard the fourth knock until you came back.'\r\n" +
                        "Head <tw.command>SOUTH</tw.command> to Tapestry Hall.\r\n" + nextHunt(player.entityId) + "\r\n<tw.command>TAPESTRY</tw.command> lists the other hunts.\r\n" + lesson +
                        "For a harder replay, carry the thread of The Last Shift, go <tw.command>DOWN</tw.command> and <tw.command>ENTER HARD</tw.command>. <tw.command>ENTER DOOR</tw.command> always joins the shared shift.\r\n");
                    return;
                } else if (room === "tapestry-mud-threadwalker:corridor-school") {
                    here = "Go <tw.command>DOWN</tw.command> to the first door, then <tw.command>ENTER DOOR</tw.command>.";
                } else {
                    here = "Use <tw.command>RECALL</tw.command> to reach Selvedge, then go <tw.command>NORTH</tw.command> and <tw.command>ENTER TEAR</tw.command> for your next door.";
                }
                advise(player, here);
                return;
            }
            if (/\b(thread|threads|key|unravel|unraveling)\b/.test(lower)) {
                advise(player, "The Last Shift gives you a length of thread. Carry it and <tw.command>ENTER HARD</tw.command> for the Unraveling.");
                advise(player, "<tw.command>ENTER DOOR</tw.command> joins the shared shift even with the thread. The key is never spent.");
                return;
            }
            if (/\b(door|doors|portal|enter|how)\b/.test(lower)) {
                advise(player, "Go <tw.command>DOWN</tw.command> to the first door, then <tw.command>ENTER DOOR</tw.command>. Come <tw.command>UP</tw.command> to find me again.");
                return;
            }
            advise(player, "<tw.command>SAY NEXT</tw.command> for directions, <tw.command>SAY DOORS</tw.command> for the first door, or <tw.command>SAY THREADS</tw.command> for the keys.");
        } catch (err) {
            // graceful: never throw into the hook dispatcher.
        }
    }
});
