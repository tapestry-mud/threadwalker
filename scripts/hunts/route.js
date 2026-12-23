import * as tapestry from "@tapestry/engine";
import { chapters } from "./chapters.js";
import { HALL, graduated } from "../frontier.js";

// All visitors to a hunt share the same rooms and physical drops.
export function address(ch, part) {
    return "tapestry-mud-threadwalker:" + ch.key + "-" + part;
}

export function chapterHere(room) {
    return room && chapters.find(ch => room.startsWith(address(ch, "")));
}

export function command(words) {
    return "<tw.command>" + words.toUpperCase() + "</tw.command>";
}

export function journal(id) {
    return String(tapestry.world.getProperty(id, "selvedge_chapters") || "").split(",").filter(Boolean);
}

export function nextChapter(id) {
    const won = journal(id);
    return chapters.find(ch => !won.includes(ch.key));
}

export function nextHunt(id) {
    const next = nextChapter(id);
    if (!next) {
        return tapestry.world.getProperty(id, "platform_key_claimed")
            ? "The Missing Street is complete. " + command("chronicle end") + " to revisit the last door."
            : "Go west from Waystone Square to Nell at the Crooked Needle. " + command("say last car") + ".";
    }
    return "Next: " + next.title + " (level " + next.start + "). " + command("enter " + next.key) + " at Tapestry Hall.";
}

function watch(ch) {
    const boss = tapestry.world.getEntitiesInRoom(address(ch, "lair"), "npc")
        .find(npc => tapestry.world.getProperty(npc.id, "template_id") === address(ch, ch.target.toLowerCase()));
    if (!boss) { return "fallen"; }
    return tapestry.combat.isInCombat(boss.id) ? "fighting" : "alive";
}

export function menu(id) {
    const won = journal(id);
    const level = tapestry.progression.getLevel(id, "combat");
    const lines = ["", "<tw.heading>The Missing Street</tw.heading>   Your combat level: " + level,
        "Shared hunts from Tapestry Hall. Levels are suggestions. [x] = memory found."];
    for (const ch of chapters) {
        lines.push((won.includes(ch.key) ? "[x] " : "[ ] ") + (ch.start + "-" + ch.end).padEnd(7) +
            command("enter " + ch.key) + " ".repeat(Math.max(1, 8 - ch.key.length)) + ch.title.padEnd(25) +
            ch.target + " " + watch(ch));
    }
    lines.push(graduated(id) || won.length ? nextHunt(id) : "Start with The Last Shift, or join a friend on any hunt.");
    lines.push(command("chronicle story") + " for your memories. " + command("chronicle forge") + " for clues and prizes.");
    return lines;
}

export function enterHunt(actor, keyword) {
    const ch = chapters.find(row => row.key === keyword);
    if (!ch || actor.roomId !== HALL) { return false; }
    const id = actor.entityId;
    if (tapestry.combat.isInCombat(id) || tapestry.world.getProperty(id, "oracle_active_run")) {
        actor.send("Finish your current fight or leave your thread first.\r\n");
        return true;
    }
    const entry = address(ch, "entry");
    if (!tapestry.world.getRoomName(entry) || !tapestry.world.teleportEntity(id, entry)) {
        actor.send("That thread is out of reach.\r\n");
        return true;
    }
    tapestry.returnaddress.set(id, HALL);
    tapestry.world.sendToRoomExcept(HALL, id, actor.name + " steps into " + ch.title + ". " + command("enter " + ch.key) + " to follow.\r\n");
    tapestry.world.sendToRoomExcept(entry, id, actor.name + " steps out of the weave.\r\n");
    actor.send("<tw.heading>" + ch.title + "</tw.heading>   Level " + ch.start + "-" + ch.end + "\r\n" +
        (journal(id).includes(ch.key) ? "" : ch.intro + "\r\n"));
    if (watch(ch) === "fallen") { actor.send(ch.target + " has fallen. The watch changes every two minutes.\r\n"); }
    tapestry.world.sendRoomDescription(id);
    return true;
}

export const ending = "The guide knocks three times on the rail. From the far side of the cloth comes a fourth knock. " +
    "For the first time she answers it. Behind her, a tram pulls in on the missing street. " +
    "Every window is full of people. On the last seat lies a little brass key with no teeth. " +
    "Someone has tied a violet thread through the bow. It leads through the door the Weaver is holding shut.";
