import * as tapestry from "@tapestry/engine";
import { cmd, say, prefix, syncFestival } from "./classes.js";

function arrive(evt) {
    const id = evt.sourceEntityId;
    tapestry.world.setProperty(id,"recall_room_id",prefix + "green");
    if (tapestry.world.getProperty(id,"village_welcome")) {
        // Let the engine's player.login handler restore the saved quest log first.
        if (evt.type === "player.login") {
            // New characters also log in. Let their welcome at tick four go first.
            const restore = tapestry.schedule.every(5, function () {
                tapestry.schedule.cancel(restore);
                syncFestival(id);
            });
        }
        return;
    }
    tapestry.world.setRace(id,"human");
    tapestry.classes.setClass(id,"villager");
    if (!tapestry.items.spawnToInventory(prefix + "knife",id)) { return; }
    tapestry.world.setProperty(id,"village_welcome",true);
    const timer = tapestry.schedule.every(4, function () {
        tapestry.schedule.cancel(timer);
        say(id,"\r\n<tw.heading>Brackenford   |   Three days until the dance</tw.heading>\r\n" +
            "Your father said to mind the barley. Your mother said to mind your shirt.\r\n" +
            "You have spent the whole walk here wondering who put your name down\r\nfor the first dance.\r\n\r\n" +
            "Merrin holds out your barley knife. 'Left this in the well again.'\r\n" +
            cmd("wear knife") + " to ready it. " + cmd("read board") + " or " + cmd("say hello") + ".");
        tapestry.world.sendRoomDescription(id);
        syncFestival(id,true);
    });
}
tapestry.events.on("character.created",arrive);
tapestry.events.on("player.login",arrive);

// Roll the poacher's pocket once per spawn. The same whistle can be
// scouted, looted and traded by the party.
tapestry.events.on("mob.spawn",evt => {
    if (evt.roomId !== prefix + "snare" ||
        tapestry.world.getProperty(evt.sourceEntityId,"template_id") !== prefix + "poacher") { return; }
    if (Math.random() < 0.15) { tapestry.items.spawnToInventory(prefix + "whistle",evt.sourceEntityId); }
});

tapestry.events.on("combat.practice.finished",evt => {
    const id = evt.targetEntityId;
    if (!evt.data.success) { say(id,"The spring resets. " + cmd("attack dummy") + " to try again."); return; }
    if (!tapestry.world.getProperty(id,"village_drill")) {
        tapestry.world.setProperty(id,"village_drill",true);
        tapestry.abilities.learn(id,"kick",{proficiency:65});
        tapestry.progression.grant(id,55,"combat","harvest");
        say(id,"Garrick shows you where to put your heel. You learn Kick and earn 55 experience. Try " + cmd("kick stoat") + " in the forest.");
    } else { say(id,"Garrick winds the spring. 'Still got it.'"); }
});

const archers = new Map();
tapestry.events.on("player.logout",evt => archers.delete(evt.sourceEntityId));
const sides = ["left","middle","right"];
tapestry.commands.register({
    name:"shoot",roles:["player"],args:{side:{type:"keyword",required:false}},
    handler(actor,args) {
        const id = actor.entityId;
        if (actor.roomId !== prefix + "field") { say(id,"The archery field is west of the Northern Road."); return; }
        const shot = String(args.side || "").toLowerCase();
        const round = archers.get(id) || {hits:0,target:Math.floor(Math.random()*3)};
        if (shot && archers.has(id) && sides.includes(shot)) {
            if (shot === sides[round.target]) { round.hits++; say(id,"Thock! The red crow spins on its peg."); }
            else { round.hits = 0; say(id,"Straw flies. A child offers to stand closer and point. Start a fresh pair."); }
            round.target = (round.target + 1 + Math.floor(Math.random()*2)) % 3;
        }
        if (round.hits === 2) {
            archers.delete(id);
            tapestry.world.sendToRoom(prefix+"field",actor.name + " hits two in a row! The children beat their heels against the fence.\r\n");
            if (!tapestry.world.getProperty(id,"village_ribbon")) {
                if (!tapestry.items.spawnToInventory(prefix+"ribbon",id)) { say(id,"Make room and shoot another pair for your ribbon."); return; }
                tapestry.world.setProperty(id,"village_ribbon",true);
                tapestry.progression.grant(id,75,"combat","harvest");
                say(id,"You earn 75 experience and a red harvest ribbon. " + cmd("wear ribbon") + " for luck.");
                if (tapestry.quests.isActive(id,prefix+"first-dance")) {
                    tapestry.quests.recordMilestone(id,prefix+"first-dance","archery");
                }
                if (tapestry.quests.isActive(id,prefix+"first-dance")) {
                    tapestry.quests.recordMilestone(id,prefix+"first-dance","archery");
                }
                syncFestival(id);
                if (tapestry.world.getProperty(id,"class") === "villager") {
                    say(id,"'That's your place in the first dance saved! Just need a trade now.' " + cmd("tradecraft") + ".");
                } else { say(id,"From the green go south twice, then east. " + cmd("reel") + " on the Lantern Floor."); }
            }
            return;
        }
        archers.set(id,round);
        const positions = sides.map((s,i) => s + " " + (i===round.target ? "red" : "black"));
        say(id,positions.join(", ") + ". Aim with " + cmd("shoot left") + ", " + cmd("shoot middle") + " or " + cmd("shoot right") + ".");
    }
});

tapestry.commands.register({
    name:"reel", roles:["player"], args:{},
    handler(actor) {
        const id = actor.entityId;
        if (actor.roomId !== prefix + "dance") { say(id,"The lantern floor is east of the Bent Spoon."); return; }
        if (!tapestry.world.getProperty(id,"village_ribbon")) { say(id,"'Where's your ribbon?' Try " + cmd("shoot") + " at the archery field."); return; }
        const job = tapestry.world.getProperty(id,"class");
        if (!job || job === "villager") { say(id,"Settle your apprenticeship first. " + cmd("tradecraft") + " lists the offers."); return; }
        tapestry.world.sendToRoom(actor.roomId,actor.name + " steps onto the boards. The fiddler takes it from the top.\r\n");
        if (tapestry.world.getProperty(id,"village_dance")) { say(id,"This time you know the steps."); return; }
        tapestry.world.setProperty(id,"village_dance",true);
        syncFestival(id);
        const welcome = {fighter:"Garrick stamps on the boards. Your crooked nail holds.",hunter:"Lysa's hound steals the first sausage. You alone see where he goes.",scholar:"Merrin offers you a pencil to sign the village book."};
        say(id,welcome[job] + "\r\nYour little sister stands on your boots, exactly as she did last year.\r\n'You put my name down?'\r\n'Of course. You'd never have asked.'\r\n\r\nHalfway through the reel you see a light moving among the graves.\r\nWhen you look again, it's gone.\r\n\r\n<tw.heading>Harvest night   |   End of the village playtest</tw.heading>\r\nThe forest stays open. Greyback hunts beyond the windbreak.");
    }
});
