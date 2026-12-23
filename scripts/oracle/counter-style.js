import * as tapestry from "@tapestry/engine";

// Commands describe the technique taught by this encounter. The response
// governs its fiction. More than one technique can express the same response.
const responses = { sidestep: "evade", brace: "guard" };
const styles = {
    walker: {
        evade: ["You slip between two beats of the bell. The blow finds only air.",
                "You let the thread draw you a step sideways. The blow whistles past.",
                "Your heel turns on a loose thread. The strike misses by a hair."],
        guard: ["You catch the weight on bent knees and drive it back.",
                "You pull the weave taut across your forearms. The impact rings like brass.",
                "You plant a heel and let the shock run down into the stones."]
    },
    mage: {
        evade: ["The blow passes through a fading image of you.", "You fold a pace of empty air and step through it."],
        guard: ["A ward fractures into blue sparks under the blow.", "You draw a burning circle. The impact scatters the ash."]
    },
    warrior: {
        evade: ["You pivot inside the swing and drive a shoulder forward.", "You drop beneath the arc, one hand skimming the floor."],
        guard: ["You lock your guard and shove back hard.", "Your boots scrape two furrows as you stop the blow cold."]
    },
    elf: {
        evade: ["You turn as lightly as a leaf in a stream.", "You hear the air part and lean clear of the strike."],
        guard: ["You bend like a willow and spring back into the blow.", "You set your feet like roots gripping stone."]
    }
};

// Keep the last choice per character and response only for this session.
const previous = new Map();
tapestry.events.on("player.logout", function (evt) { previous.delete(evt.sourceEntityId); });

function describe(id, response) {
    const lines = [];
    for (const key of ["class", "race"]) {
        const style = String(tapestry.world.getProperty(id, key) || "").split(":").pop().toLowerCase();
        if (Object.prototype.hasOwnProperty.call(styles, style)) {
            lines.push(...styles[style][response]);
        }
    }
    const pool = lines.length ? lines : styles.walker[response];
    const last = previous.get(id) || {};
    const choices = pool.filter(line => line !== last[response]);
    const text = choices[Math.floor(Math.random() * choices.length)];
    last[response] = text;
    previous.set(id, last);
    return text;
}

tapestry.combat.registerWindow("threadwalker-counter", function (ctx) {
    const verb = ctx.command && ctx.command.verb;
    if (!verb) { return { outcome: "WEATHERED", narrationKey: "weathered" }; }
    if (verb !== ctx.swell.requiredCounter) {
        return { outcome: "WHIFFED", narrationKey: "whiffed" };
    }

    const result = { outcome: "COUNTERED", narrationKey: "countered" };
    const pct = tapestry.world.getProperty(ctx.target.id, "swell_chunk_pct");
    const target = pct && tapestry.world.getEntity(ctx.target.id);
    const impact = target
        ? " Your counter " + tapestry.combat.formatDamageVerb(
            Math.floor(tapestry.stats.get(ctx.target.id).maxHp * pct / 100)) + " " + target.name + "."
        : " Your counter lands.";
    if (verb === "sever") {
        result.narration = "You catch the false thread between finger and thumb. <tw.weave>Snap.</tw.weave> The far end lashes back." + impact;
        return result;
    }
    const response = responses[verb];
    if (response) {
        const dummy = tapestry.world.getProperty(ctx.target.id, "template_id") === "tapestry-mud-threadwalker:practice-dummy";
        result.narration = describe(ctx.actor.id, response) + (dummy
            ? " The dummy folds in half. [0 HP] 'Right on the beat!' the guide cheers."
            : impact);
    }
    return result;
});
