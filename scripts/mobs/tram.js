import * as tapestry from "@tapestry/engine";
import { nextChapter } from "../hunts/route.js";

const fare = "tapestry-mud-threadwalker:last-fare";
const star = "tapestry-mud-threadwalker:paper-star";

function hasStar(id) {
    return tapestry.inventory.getContents(id).some(function (item) {
        return tapestry.world.getProperty(item.id, "template_id") === star;
    });
}

function lastCar(id) {
    const missing = nextChapter(id);
    if (missing) {
        tapestry.world.send(id, "Nell listens. 'One of the rails is still missing. Try " + missing.title + ".' <tw.command>TAPESTRY</tw.command> lists departures.\r\n");
        return;
    }
    if (tapestry.world.getProperty(id, "platform_key_claimed")) {
        tapestry.world.send(id, "Nell whistles four notes. This time someone in the kitchen whistles back.\r\n");
        return;
    }
    if (!tapestry.items.spawnToInventory("tapestry-mud-threadwalker:platform-key", id)) {
        tapestry.world.send(id, "Nell sets something aside for you. Make room and <tw.command>SAY LAST CAR</tw.command> again.\r\n");
        return;
    }
    tapestry.world.setProperty(id, "platform_key_claimed", true);
    const starLine = tapestry.quests.isCompleted(id, fare)
        ? "Nell takes the crooked paper star from behind her ear and pins it to his cap."
        : "Nell stares at his green uniform. 'You grew into it.'";
    tapestry.world.send(id, "The door bangs open. The conductor stands there, dripping on the mat.\r\n" +
        "'Sorry, Mum. Last car ran late.'\r\n" + starLine + "\r\n" +
        "He slides <tw.discovery>the Key to Platform Zero</tw.discovery> along the bar to you. 'Found it on the last seat.'\r\n" +
        "<tw.command>READ KEY</tw.command> or <tw.command>WEAR KEY</tw.command>. The Missing Street is complete.\r\n");
}

tapestry.mobs.registerScript("tapestry-mud-threadwalker:nell", {
    onSay: function (mob, player, text) {
        if (/^last car$/i.test(text.trim())) { lastCar(player.entityId); return; }
        if (!/\b(work|fare)\b/i.test(text.trim())) { return; }
        const id = player.entityId;
        if (tapestry.quests.isCompleted(id, fare)) {
            if (tapestry.world.getProperty(id, "platform_key_claimed")) {
                tapestry.world.send(id, "Nell nods toward the kitchen. 'He's doing the washing up. Years of it.'\r\n");
                return;
            }
            tapestry.world.send(id, "Nell sets an extra place at the bar. 'Just in case.'\r\n");
            return;
        }
        if (!tapestry.quests.isActive(id, fare)) {
            tapestry.quests.offer(id, fare, {});
            if (!tapestry.quests.isActive(id, fare)) {
                tapestry.world.send(id, "Nell nods at your journal. 'Check your <tw.command>QUESTS</tw.command> and come back when you have room.'\r\n");
                return;
            }
        }
        tapestry.world.send(id, hasStar(id) ? "Nell holds out a trembling hand. <tw.command>GIVE STAR TO NELL</tw.command>.\r\n" :
            "Nell touches the token at her ear. 'Ask him what the fare is. I can't go down there again.'\r\nGo <tw.command>SOUTH</tw.command>, then <tw.command>DOWN</tw.command>. <tw.command>SAY FARE</tw.command> to the conductor.\r\n");
    },
    onGive: function (mob, player, item) {
        if (tapestry.world.getProperty(item.entityId, "template_id") !== star) { return; }
        if (!tapestry.inventory.destroy(mob.entityId, item.entityId)) { return; }
        tapestry.world.send(player.entityId, "Nell holds the star to the light. 'My boy always punched them crooked.' She tucks it behind her ear.\r\nGo <tw.command>EAST</tw.command> twice for supplies. <tw.command>LIST</tw.command> for prices.\r\n");
    }
});

tapestry.mobs.registerScript("tapestry-mud-threadwalker:conductor", {
    onSay: function (mob, player, text) {
        if (!/^fare$/i.test(text.trim())) { return; }
        const id = player.entityId;
        if (!tapestry.quests.isActive(id, fare)) {
            tapestry.world.send(id, tapestry.quests.isCompleted(id, fare) ? "The conductor nods. 'She still sets a place for me?'\r\n" :
                "The conductor taps his empty palm. 'Nell keeps the tokens.' Go <tw.command>UP</tw.command>, then <tw.command>NORTH</tw.command> and <tw.command>SAY WORK</tw.command>.\r\n");
            return;
        }
        if (!hasStar(id)) {
            if (!tapestry.items.spawnToInventory(star, id)) { return; }
            tapestry.world.send(id, "The conductor feeds a ticket into his punch. A crooked paper star falls into your hand. 'Tell Mum the last car's running late.'\r\n");
        }
        tapestry.world.send(id, "Go <tw.command>UP</tw.command>, then <tw.command>NORTH</tw.command>. <tw.command>GIVE STAR TO NELL</tw.command>.\r\n");
    }
});
