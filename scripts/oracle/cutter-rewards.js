import * as tapestry from "@tapestry/engine";
import { SCHOOL_TEMPLATE } from "../frontier.js";

// Roll once on the living cutter. Core moves the actual item to the corpse.
tapestry.events.on("thread.boss.spawned", function (evt) {
    var data = evt.data;
    if (data.templateId !== SCHOOL_TEMPLATE) { return; }
    var rare = Math.random() < 0.10;
    var item = rare ? "annotated-notes" : "cutters-notes";
    // Independent of the book. Equip the actual item so LOOK, death and
    // trading all use the same object.
    if (Math.random() < 0.01) {
        var relic = tapestry.items.spawnToInventory("tapestry-mud-threadwalker:last-thimble", data.bossId);
        if (relic) {
            var equipped = tapestry.equipment.equip(data.bossId, relic.id, "finger");
            tapestry.world.sendToRoom(data.roomId, equipped && equipped.success
                ? "<tw.discovery>A silver thimble</tw.discovery> flashes on the cutter's hand. <tw.command>LOOK CUTTER</tw.command>.\r\n"
                : "A silver thimble glints in the cutter's pocket.\r\n");
        }
    }
    var book = tapestry.items.spawnToInventory("tapestry-mud-threadwalker:" + item, data.bossId);
    if (book) {
        var held = tapestry.equipment.equip(data.bossId, book.id, "held");
        if (held && held.success) {
            tapestry.world.sendToRoom(data.roomId, rare
                ? "The cutter studies <tw.discovery>a red-stitched notebook</tw.discovery>. The margins show how to turn a blade. Parry!\r\n"
                : "The cutter checks a little notebook of footwork diagrams.\r\n");
        }
    }
    // This extra book stays in a pocket. Scouts can discover it before combat.
    if (Math.random() < 0.10) {
        tapestry.items.spawnToInventory("tapestry-mud-threadwalker:scouts-guide", data.bossId);
    }
});

tapestry.events.on("thread.shared.cleared", function (evt) {
    if (evt.data.templateId !== SCHOOL_TEMPLATE) { return; }
    var loot = evt.data.corpseId ? tapestry.inventory.getContents(evt.data.corpseId) || [] : [];
    if (loot.some(function (item) { return item.name === "the Last Thimble"; })) {
        tapestry.world.sendToRoom(evt.data.roomId,
            "<tw.discovery>The Last Thimble</tw.discovery> rolls into a fold of the coat. <tw.command>GET THIMBLE FROM CORPSE</tw.command> before leaving.\r\n");
    }
    tapestry.world.sendToRoom(evt.data.roomId,
        "The cutter's notebook lies in the coat. Decide who takes it. <tw.command>GET NOTES FROM CORPSE</tw.command>, then <tw.command>READ NOTES</tw.command>.\r\n" +
        "The notes improve Kick. A rare red-stitched edition also teaches Parry. <tw.command>LEAVE</tw.command> when ready.\r\n");
});

// Older characters can have Kick at 60% with a stale 25% practice limit.
tapestry.events.on("player.login", function (evt) {
    var id = evt.sourceEntityId;
    if (!id) { return; }
    ["kick", "parry"].forEach(function (skill) {
        if (tapestry.abilities.getProficiency(id, skill) != null) {
            tapestry.training.setCap(id, skill, "master");
        }
    });
});
