import * as tapestry from "@tapestry/engine";
import { SCHOOL_TEMPLATE } from "../frontier.js";

// Oracle reuses a player's run slug on replay. Reset only after a successful
// start, so a rejected second ENTER cannot duplicate the book.
var placed = {};
export function beginSchoolRun(entityId) {
    delete placed[entityId];
}

tapestry.events.on("player.direction.moved", function (evt) {
    var data = evt && evt.data;
    if (!data || !data.entityId || !data.toRoom) { return; }
    var id = data.entityId;
    if (placed[id]) { return; }
    var run = String(tapestry.world.getProperty(id, "oracle_active_run") || "").split("|")[0];
    if (!run || String(data.toRoom).indexOf("oracle-run:" + run + "-") !== 0) { return; }
    if (tapestry.world.getProperty(id, "oracle_run_template") !== SCHOOL_TEMPLATE) { return; }

    // The free primer cannot raise proficiency. Veterans hunt the cutter.
    if (tapestry.abilities.getProficiency(id, "kick") != null) {
        placed[id] = true;
        return;
    }
    var book = tapestry.items.createFromTemplate("tapestry-mud-threadwalker:book-of-the-kick");
    if (!book || !book.id) { return; }
    tapestry.world.placeEntity(book.id, data.toRoom);
    placed[id] = true;
    tapestry.world.sendToRoom(data.toRoom,
        "A thin manual lies open on the floor. <tw.command>GET BOOK</tw.command>, then <tw.command>READ BOOK</tw.command> to learn Kick. Type <tw.command>MAP</tw.command> for directions or <tw.command>HELP COUNTERS</tw.command> for timing.\r\n");
});
