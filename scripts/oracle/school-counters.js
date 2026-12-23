import * as tapestry from "@tapestry/engine";
import { SCHOOL_TEMPLATE } from "../frontier.js";

// Either side can start the fight. Change only the school's narration.
// The engine owns the random attack, opening, input window and damage.
tapestry.events.on("combat.engage", function (evt) {
    if (!evt || !evt.sourceEntityId || !evt.targetEntityId || !evt.roomId) { return; }
    var player = evt.sourceEntityId;
    var foe = evt.targetEntityId;
    var data = evt.data || {};
    var name = data.targetName;
    if (tapestry.world.getProperty(player, "swell_window")) {
        player = evt.targetEntityId;
        foe = evt.sourceEntityId;
        name = data.attackerName;
    }
    var run = String(tapestry.world.getProperty(player, "oracle_active_run") || "").split("|")[0];
    if (!run || String(evt.roomId).indexOf("oracle-run:" + run + "-") !== 0) { return; }
    if (tapestry.world.getProperty(player, "oracle_run_template") !== SCHOOL_TEMPLATE) { return; }
    if (tapestry.world.getProperty(foe, "swell_line1_counter") !== "sidestep" ||
        tapestry.world.getProperty(foe, "swell_line2_counter") !== "brace") { return; }

    name = name ? name.charAt(0).toUpperCase() + name.slice(1) : "Your foe";
    tapestry.world.setProperty(foe, "swell_line1_tell_full", name + " draws back for a <danger>STRIKE</danger>. Wait for the opening, then <tw.command>SIDESTEP</tw.command>.");
    tapestry.world.setProperty(foe, "swell_line2_tell_full", name + " rears back for a <danger>SLAM</danger>. Wait for the opening, then <tw.command>BRACE</tw.command>.");
    tapestry.world.setProperty(foe, "swell_early_whiff", "The blow catches you off balance. Wait for An opening!");
    tapestry.world.setProperty(foe, "swell_window", "threadwalker-counter");
    tapestry.world.setProperty(foe, "swell_narration_whiffed", "The blow gets through. <tw.command>SIDESTEP</tw.command> a strike. <tw.command>BRACE</tw.command> for a slam.");
    tapestry.world.setProperty(foe, "swell_narration_weathered", "The blow lands. Next time, answer An opening! with the word you hear.");
});
