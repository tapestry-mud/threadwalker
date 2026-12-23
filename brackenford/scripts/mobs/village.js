import * as tapestry from "@tapestry/engine";
import { prefix, cmd, say, trades, accept, reviewLesson } from "../classes.js";

const jobs = [
    { key:"grain", giver:"father", item:"sack", xp:85,
      task:"'I can manage it.' He tries. 'All right, maybe just this once.'",
      reply:"The miller sets a pair of boots on the scales. 'Tell your dad I made good on our bet.' " + cmd("wear boots") + "." },
    { key:"wheel", giver:"garrick", item:"hoop", xp:105,
      task:"'Mill cart threw a wheel. Bring me the hoop before the dancers start hauling boards.'",
      reply:"Garrick lets you swing the hammer. The last nail bends. 'Leave it. It'll hold.' He gives you a short iron sword. " + cmd("remove knife") + ", " + cmd("wear sword") + ". Try the dummy east of here." },
    { key:"trail", giver:"lysa", item:"cast", xp:110,
      task:"'If I wanted a dead fox I'd ask the hound. I want to know if it's the one I patched up.'",
      reply:"'That nick there. That's my girl.' Lysa takes down the henhouse snare and ties a wrist wrap on your pack. " + cmd("wear wrap") + "." },
    { key:"letter", giver:"merrin", item:"rubbing", xp:90,
      task:"'Someone's been leaving flowers on an unmarked grave. I'd like to know who they're for.'",
      reply:"'Just the last three letters.' Merrin opens a drawer full of older rubbings. 'That's one more than last year.' He slips you a slate charm. " + cmd("wear charm") + "." },
    { key:"pies", giver:"pip", item:"apples", xp:80,
      task:"'Your mother bet me I couldn't make a pie with those apples. We're going halves.'",
      reply:"Pip takes a bite. One eye closes. 'Good. Won't need the lemons.' Your share is eighteen gold." }
];

function collect(id,key) {
    const job = jobs.find(j => j.key === key);
    if (!tapestry.quests.isActive(id,prefix + key)) {
        say(id,"Try " + cmd("say work") + " with " + job.giver + " first.");
        return;
    }
    const template = prefix + job.item;
    const held = tapestry.inventory.getContents(id).some(i => tapestry.world.getProperty(i.id,"template_id") === template);
    if (!held && !tapestry.items.spawnToInventory(template,id)) {
        say(id,"Make some room in your pack and try again.");
        return;
    }
    if (key === "grain") {
        say(id,held ? "The sack is already on your shoulder." : "You hoist the barley onto your shoulder.");
        return;
    }
    const receiver = job.giver;
    say(id, (held ? "You already have " : "You pack ") + "the " + job.item + ". " + cmd("give " + job.item + " to " + receiver) + ".");
}

function work(id, job) {
    const key = prefix + job.key;
    if (tapestry.quests.isCompleted(id,key)) {
        const trade = trades.find(t => t.task === job.key);
        if (trade && reviewLesson(id,trade)) { return; }
        if (trade && tapestry.world.getProperty(id,"class") === "villager") {
            say(id,"'There's a place here for you at level 5.' " + cmd("say accept " + trade.key) + " here chooses " + trade.name + " permanently for this playtest.");
        } else { say(id,job.key === "grain" ? "Your father nudges your shoulder. 'Go on. I'll finish the fence.'" : "'That's enough work. Save your feet for the dance.'"); }
        return;
    }
    if (tapestry.quests.isActive(id,key)) {
        if (job.key === "grain") { collect(id,job.key); }
        say(id,"Check " + cmd("quests " + job.key) + " for directions.");
        return;
    }
    tapestry.quests.offer(id,key,{});
    if (!tapestry.quests.isActive(id,key)) { say(id,"Check " + cmd("quests") + " and make room for another job."); return; }
    say(id,job.task);
    if (job.key === "grain") { collect(id,"grain"); }
}

tapestry.commands.register({
    name:"work",roles:["player"],args:{},
    handler(actor) {
        const here = tapestry.world.getEntitiesInRoom(actor.roomId,"npc");
        const local = here.map(npc => tapestry.world.getProperty(npc.id,"template_id"));
        const job = jobs.find(j => local.includes(prefix + j.giver));
        if (job) { work(actor.entityId,job); return; }
        say(actor.entityId,local.includes(prefix + "miller")
            ? "'Talk to Garrick at the smithy or your father at the barn.'"
            : "Nobody here has work. Try the barn, the inn, the green, the lodge or the smithy. " + cmd("map") + ".");
    }
});

for (const who of [...jobs.map(j => j.giver),"miller"]) {
    tapestry.mobs.registerScript(prefix + who, {
        onSay(mob,player,text) {
            const id = player.entityId;
            const words = text.trim().toLowerCase();
            const choice = /^accept (fighter|hunter|scholar)$/.exec(words);
            if (choice) { accept(id,tapestry.world.getEntityRoomId(id),choice[1]); return; }
            if (who === "miller") {
                if (words === "wheel") { collect(id,"wheel"); }
                else if (words === "work") { say(id,"'Talk to Garrick at the smithy or your father at the barn.'"); }
                return;
            }
            if (words === "work") { work(id,jobs.find(j => j.giver === who)); }
            if (who === "merrin" && /^(hello|hi|next)$/.test(words)) {
                say(id,"Merrin cuts off a slice for you. 'Your father's after you. If you're after someone else, Garrick's just east.' " + cmd("map") + " or " + cmd("say work") + ".");
            }
        }
    });
}

for (const [verb,object,room,key] of [["track","","ford","trail"],["rub","stone","graves","letter"],["pick","apples","orchard","pies"]]) {
    tapestry.commands.register({name:verb,roles:["player"],args:object ? {what:{type:"keyword",required:false}} : {},
        handler(actor,args) {
            if (actor.roomId !== prefix + room || (object && String(args.what || "").toLowerCase() !== object)) {
                actor.send("Try " + cmd((verb + " " + object).trim()) + " at " + tapestry.world.getRoomName(prefix + room) + ".\r\n"); return;
            }
            collect(actor.entityId,key);
        }
    });
}

tapestry.events.on("quest.completed", evt => {
    const job = jobs.find(j => prefix + j.key === evt.data.questId);
    if (!job) { return; }
    const id = evt.sourceEntityId;
    tapestry.progression.grant(id,job.xp,"combat","harvest");
    say(id,job.reply + "\r\n<tw.gift>" + job.xp + " experience.</tw.gift>");
    if (trades.some(t => t.task === job.key) && tapestry.world.getProperty(id,"class") === "villager") { work(id,job); }
});
