import * as tapestry from "@tapestry/engine";

export const prefix = "tapestry-mud-threadwalker:";
export const cmd = words => "<tw.command>" + words.toUpperCase() + "</tw.command>";
export const say = (id, text) => tapestry.world.send(id, text + "\r\n");

tapestry.races.register({
    id: "human", name: "Human", race_category: "human",
    tagline: "Born in the valley", description: "Raised between the mountains and the old forest.",
    stat_caps: { strength:25, intelligence:25, wisdom:25, dexterity:25, constitution:25, luck:25 },
    racial_flags: []
});

export const trades = [
    { key:"fighter", name:"Fighter", mentor:"Garrick", room:"smithy", task:"wheel",
      skill:"bash", passive:"parry", tip:"BASH WOLF",
      oath:"Garrick banks the fire and takes two ash swords down from the rafters.\r\n'Right, Crooked Nail. Show me your guard.'",
      lesson:[
          "His blade raps your knuckles twice. On the third pass he turns your wrist a fraction. His sword slides past your ear.",
          "'That's a parry. Again.'",
          "By the time he stops calling the strokes, your hands can do it on their own.",
          "",
          "He straps a leather pad to his chest. 'Now step in. Drive through me with your shoulder.'",
          "Your first bash barely stirs him. The second sends him backwards into the coal bin.",
          "For a long moment all you can see is his boots. Then you hear him laughing."
      ],
      sendoff:"'Back out to the fields with you, Crooked Nail. There's a lean wolf after the lambs up at the Windbreak. Give it that second one.'" },
    { key:"hunter", name:"Hunter", mentor:"Lysa", room:"lodge", task:"trail",
      skill:"peek", passive:"dodge", tip:"PEEK POACHER",
      oath:"Lysa whistles once. The hound comes to sit beside you. 'He picked you three days ago. I thought I'd let you catch up.'" },
    { key:"scholar", name:"Scholar", mentor:"Merrin", room:"green", task:"letter",
      skill:"cure_light", passive:"shield", tip:"CAST CURE LIGHT",
      oath:"Merrin turns his notebook over. Half the pages are blank. 'Start at this end. We'll meet in the middle.'" }
];

for (const trade of [{key:"villager", name:"Villager"}, ...trades]) {
    tapestry.classes.register({
        id:trade.key, name:trade.name, track:"combat",
        tagline:trade.mentor ? "Apprentice to " + trade.mentor : "At home in Brackenford",
        description:trade.oath || "Still deciding what to be.",
        level_up_flavor:"You feel a little more sure of yourself.",
        allowed_categories:["human"], allowed_genders:["male","female","other"],
        path:trade.skill ? [{level:5,ability_id:trade.skill},{level:5,ability_id:trade.passive}] : []
    });
}

function training(id, trade, first) {
    if (!trade.lesson) {
        say(id, trade.oath + "\r\n<tw.gift>You are a " + trade.name + ".</tw.gift> Try " + cmd(trade.tip) +
            ". " + cmd("tree") + " shows your training.");
        return;
    }
    const lines = first ? [trade.oath] : ["You remember your first lesson with " + trade.mentor + "."];
    lines.push("", ...trade.lesson, "");
    if (first) { lines.push("<tw.gift>You are a " + trade.name + ".</tw.gift>"); }
    lines.push("Parry works automatically in combat. " + cmd("tree") + " shows your training.",
        "", trade.sendoff, "From the smithy, go " + cmd("west") + " once, then " + cmd("north") +
        " five times. Try " + cmd(trade.tip) + ".");
    say(id, lines.join("\r\n"));
}

export function reviewLesson(id, trade) {
    if (!trade.lesson || tapestry.world.getProperty(id,"class") !== trade.key) { return false; }
    training(id, trade, false);
    return true;
}

function festivalHint(id) {
    if (tapestry.world.getProperty(id,"village_dance")) { return ""; }
    const won = tapestry.world.getProperty(id,"village_ribbon");
    const apprentice = tapestry.world.getProperty(id,"class") !== "villager";
    if (!won) {
        return "The red harvest ribbon is your ticket to the first dance.\r\n" +
            "Go north then west from the green. " + cmd("shoot") + " and hit the red crow twice in a row.";
    }
    return apprentice
        ? "You won your place in the first dance. From the green go south twice,\r\nthen east to the Lantern Floor. Type " + cmd("reel") + "."
        : "Your archery win holds your place in the first dance. Choose a trade next.";
}

// Saved village accomplishments also cover characters who started before this quest.
export function syncFestival(id, announce = false) {
    const quest = prefix + "first-dance";
    if (tapestry.quests.isCompleted(id,quest)) { return; }
    const job = tapestry.world.getProperty(id,"class");
    if (!job) { return; }
    const fresh = !tapestry.quests.isActive(id,quest);
    if (fresh) { tapestry.quests.offer(id,quest,{silent:!announce}); }
    const won = tapestry.world.getProperty(id,"village_ribbon");
    const danced = tapestry.world.getProperty(id,"village_dance");
    if (danced) {
        tapestry.quests.recordMilestone(id,quest,"pelt");
        tapestry.quests.recordMilestone(id,quest,"market");
    }
    if (won || danced) { tapestry.quests.recordMilestone(id,quest,"archery"); }
    if (job !== "villager" || danced) { tapestry.quests.recordMilestone(id,quest,"trade"); }
    if (danced) {
        tapestry.quests.recordMilestone(id,quest,"pelt");
        tapestry.quests.recordMilestone(id,quest,"market");
        tapestry.quests.recordMilestone(id,quest,"reel");
    } else if (fresh && !announce) {
        say(id,"<tw.heading>A Place in the First Dance</tw.heading>   " + cmd("quests") + "\r\n" + festivalHint(id));
    }
}

export function accept(id, room, choice) {
    const trade = trades.find(t => t.key === choice);
    if (!trade || room !== prefix + trade.room) {
        say(id, "Visit the right teacher. " + cmd("tradecraft") + " lists their offers.");
        return;
    }
    if (tapestry.world.getProperty(id,"class") !== "villager") {
        say(id, "You've already taken an apprenticeship.");
        return;
    }
    if (!tapestry.quests.isCompleted(id,prefix + trade.task) || tapestry.progression.getLevel(id,"combat") < 5) {
        say(id, "Finish " + trade.mentor + "'s work and reach level 5 first. " + cmd("say work") + ".");
        return;
    }
    tapestry.classes.setClass(id,trade.key);
    if (tapestry.world.getProperty(id,"class") !== trade.key) { say(id, "The apprenticeship could not be recorded."); return; }
    for (const skill of [trade.skill, trade.passive]) {
        const trained = skill === trade.skill ? 72 : 55;
        tapestry.abilities.setProficiency(id,skill,Math.max(trained,tapestry.abilities.getProficiency(id,skill) || 0));
    }
    training(id, trade, true);
    syncFestival(id);
    say(id,"\r\n<tw.heading>Harvest Festival</tw.heading>   " + cmd("quests") + "\r\n" + festivalHint(id));
}

tapestry.commands.register({
    name:"tradecraft",roles:["player"],args:{},
    handler(actor) {
        const id = actor.entityId;
        const level = tapestry.progression.getLevel(id,"combat");
        const current = tapestry.world.getProperty(id,"class");
        const lines = ["<tw.heading>Brackenford apprenticeships</tw.heading>   " + current + "   Level " + level];
        for (const t of trades) {
            const done = tapestry.quests.isCompleted(id,prefix + t.task);
            const status = !done ? cmd("say work") : level < 5 ? "Ready at level 5" : cmd("say accept " + t.key);
            lines.push(t.name + " - " + t.mentor + " at " + tapestry.world.getRoomName(prefix + t.room),
                "  " + t.skill.replace("_"," ") + " and " + t.passive +
                (current === "villager" ? "   " + status : (current === t.key ? "   Your trade" : "")));
        }
        if (current === "villager") { lines.push("Try any job. Accepting at your teacher chooses one class permanently for this playtest."); }
        const hint = festivalHint(id);
        if (hint) { lines.push("",hint); }
        actor.send(lines.join("\r\n") + "\r\n");
    }
});
