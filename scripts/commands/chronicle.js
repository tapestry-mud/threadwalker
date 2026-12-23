import * as tapestry from "@tapestry/engine";
import { chapters } from "../hunts/chapters.js";
import { command, chapterHere, menu, journal, ending } from "../hunts/route.js";

tapestry.commands.register({
    name: "chronicle",
    roles: ["player"],
    args: { chapter: { type: "keyword", required: false } },
    handler: function (actor, resolved) {
        const key = String(resolved.chapter || "").toLowerCase();
        const id = actor.entityId;
        const won = journal(id);
        if (key === "story") {
            const pages = chapters.filter(ch => won.includes(ch.key))
                .map(ch => "<tw.heading>" + ch.title + "</tw.heading>\r\n" + ch.story);
            actor.send((pages.join("\r\n\r\n") || "Your first memory lies in the forge.") + "\r\n");
            return;
        }
        if (key === "end") {
            actor.send((chapters.every(ch => won.includes(ch.key)) ? ending :
                "Recover all six memories to see the ending. " + command("tapestry") + " lists the hunts.") + "\r\n");
            return;
        }
        const ch = key ? chapters.find(row => row.key === key) : chapterHere(actor.roomId);
        if (!ch) {
            const lines = menu(id);
            lines.push("Use " + command("chronicle") + " with a thread name to reread its memory.");
            actor.send(lines.join("\r\n") + "\r\n");
            return;
        }
        const lines = [
            "<tw.heading>" + ch.title + "</tw.heading>  |  Levels " + ch.start + "-" + ch.end,
            ch.intro, command("enter " + ch.key) + " from Tapestry Hall. " + command("map") + " inside.",
            "", "Hunt " + ch.boss + ". " + command("look " + ch.target) + " to scout, " + command("attack " + ch.target) + " to fight.",
            "Wait for 'An opening!' before you answer.",
            command(ch.technique) + " when " + ch.evade + ".",
            command("brace") + " when " + ch.guard + ".",
            ...(ch.repertoire ? [command("sever") + " a violet tether. The Echo changes its attacks."] : []),
            "A friend can " + command("tug") + " at the " + ch.lever + " for two extra seconds per opening.",
            "", "Gear: " + ch.kit + " from the " + ch.side + ", " + ch.prize + " from " + ch.target + ".",
            ch.weapon + " is carried by " + ch.hunter + ".",
            "Field manual: " + ch.manual + " (30% in the boss's pocket).",
            "Scouts can " + command("peek " + ch.target) + ". The Cutter sometimes carries a guide.",
            "Artifact: " + ch.artifact + " (1 in 100 per spawn).",
            "If found, " + command("get " + ch.relicKeyword + " from corpse") + ", then " + command("wear " + ch.relicKeyword) + ".",
            "Boss loot is shared. Agree who takes it. " + command("leave") + " returns to the Hall."
        ];
        if (won.includes(ch.key)) { lines.push("", "<tw.weave>Recovered memory</tw.weave>", ch.story); }
        actor.send(lines.join("\r\n") + "\r\n");
    }
});
