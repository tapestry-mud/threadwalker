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

// What each trade is. How a trade is offered, gated, granted and taught lives in
// quests/trades: one quest per trade, sharing the "apprenticeship" choice.
export const trades = [
    { key:"fighter", name:"Fighter", mentor:"Garrick", room:"smithy", task:"wheel", skill:"bash", passive:"parry",
      invitation:"Garrick grins. 'Ready to trade that hammer for a sword, Crooked Nail?'",
      oath:"Garrick banks the fire and takes two ash swords down from the rafters." },
    { key:"hunter", name:"Hunter", mentor:"Lysa", room:"lodge", task:"trail", skill:"peek", passive:"dodge",
      invitation:"Lysa nods at the woods. 'Time I showed you what the hound misses.'",
      oath:"Lysa whistles once. The hound comes to sit beside you." },
    { key:"scholar", name:"Scholar", mentor:"Merrin", room:"green", task:"letter", skill:"cure_light", passive:"shield",
      invitation:"Merrin pats the bench. 'Three letters were enough. Come study with me.'",
      oath:"Merrin turns his notebook over. Half the pages are blank." }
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

// Room descriptions are shared. Only the player looking gets their offer.
tapestry.events.on("room.described", evt => {
    const id = evt.sourceEntityId;
    const trade = trades.find(t => prefix + t.room === evt.roomId);
    if (!id || !trade) { return; }
    for (const option of tapestry.quests.getChoice(id, prefix + "apprenticeship")) {
        if (option.id !== prefix + trade.key) { continue; }
        if (option.status === "open") {
            say(id, trade.invitation + "\r\n" + cmd("say " + option.say) +
                " to become a " + trade.name + ". This choice is permanent.");
        } else if (option.status === "locked" && !tapestry.quests.isCompleted(id, prefix + trade.task)) {
            if (!tapestry.quests.getState(id)?.active.some(q => q.questId === prefix + trade.task)) {
                say(id, trade.mentor + " could use a hand. " + cmd("say work") + " to help.");
            }
        }
        return;
    }
});

tapestry.commands.register({
    name:"tradecraft",roles:["player"],args:{},
    handler(actor) {
        const id = actor.entityId;
        const level = tapestry.progression.getLevel(id,"combat");
        const current = tapestry.world.getProperty(id,"class");
        const lines = ["<tw.heading>Brackenford apprenticeships</tw.heading>   " + current + "   Level " + level];
        for (const option of tapestry.quests.getChoice(id,prefix + "apprenticeship")) {
            const t = trades.find(trade => prefix + trade.key === option.id);
            if (!t) { continue; }
            const worked = tapestry.quests.isCompleted(id,prefix + t.task);
            const status = {
                open: cmd("say " + option.say),
                locked: worked ? "Ready at level 5" : cmd("say work"),
                active: "Your trade", done: "Your trade", closed: ""
            }[option.status] || "";
            lines.push(t.name + " - " + t.mentor + " at " + tapestry.world.getRoomName(prefix + t.room),
                "  " + t.skill.replace("_"," ") + " and " + t.passive + (status ? "   " + status : ""));
        }
        if (current === "villager") { lines.push("Try any job. Accepting at your teacher chooses one class permanently for this playtest."); }
        lines.push("",cmd("quests") + " shows your next step.");
        actor.send(lines.join("\r\n") + "\r\n");
    }
});
