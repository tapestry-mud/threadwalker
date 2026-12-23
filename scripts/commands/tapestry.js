import * as tapestry from "@tapestry/engine";
import { menu, chapterHere } from "../hunts/route.js";
import { heldThreadFor } from "@tapestry/oracle";
import { HALL, SCHOOL_DOOR, ACADEMY, SCHOOL_TEMPLATE } from "../frontier.js";

tapestry.commands.register({
    name: "tapestry",
    roles: ["player"],
    handler: function (actor) {
        const here = actor.roomId;
        const lines = ["<title>The Great Tapestry</title>", "The Last Shift  |  Level 1  |  Shared hunt",
            "Silence the bell keeper, then face the cutter. <tw.command>HELP SHIFT</tw.command> for details."];
        if (chapterHere(here)) {
            lines.push("<tw.command>LEAVE</tw.command> returns to Tapestry Hall. <tw.command>MAP</tw.command> shows the local trails.");
        } else if (here === HALL || here === SCHOOL_DOOR) {
            lines.push(here === HALL ? "<tw.command>ENTER SHIFT</tw.command> to join. <tw.command>NORTH</tw.command> to practice counters." :
                "<tw.command>ENTER DOOR</tw.command> to join. <tw.command>UP</tw.command> to practice counters.");
            lines.push(heldThreadFor(actor.entityId, SCHOOL_TEMPLATE)
                ? "<tw.command>ENTER HARD</tw.command> for a private Unraveling."
                : "Earn the school's thread to unlock a private Unraveling.");
        } else if (here === ACADEMY) {
            lines.push("<tw.command>DOWN</tw.command> then <tw.command>ENTER DOOR</tw.command> to join. <tw.command>SOUTH</tw.command> twice to Waystone Square.");
        } else {
            lines.push("From Waystone Square go <tw.command>NORTH</tw.command> and <tw.command>ENTER SHIFT</tw.command>.");
        }
        lines.push(...menu(actor.entityId));
        actor.send(lines.join("\r\n") + "\r\n");
    }
});
