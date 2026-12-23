import * as tapestry from "@tapestry/engine";

const answers = {
    villager: ["You slip aside as neatly as you dodge a kick in the milking shed.", "You set your shoulder as if lifting a cart."],
    fighter: ["You turn inside the blow, just as Garrick showed you.", "You catch the blow on your guard and drive it back."],
    hunter: ["One quiet step leaves your foe striking empty air.", "You plant your feet and let the weight roll past."],
    scholar: ["You count the beats and move on the last.", "A pale line flashes between your palms and holds."]
};

tapestry.combat.registerWindow("threadwalker-counter", ctx => {
    const verb = ctx.command && ctx.command.verb;
    if (!verb) { return {outcome:"WEATHERED", narrationKey:"weathered"}; }
    if (verb !== ctx.swell.requiredCounter) { return {outcome:"WHIFFED", narrationKey:"whiffed"}; }
    const result = {outcome:"COUNTERED", narrationKey:"countered"};
    const foe = ctx.target.id;
    if (tapestry.world.getProperty(foe,"encounter") === "drill") { return result; }
    const style = answers[tapestry.world.getProperty(ctx.actor.id,"class")] || answers.villager;
    const damage = Math.floor(tapestry.stats.get(foe).maxHp * tapestry.world.getProperty(foe,"swell_chunk_pct") / 100);
    result.narration = style[verb === "sidestep" ? 0 : 1] + " Your counter " +
        tapestry.combat.formatDamageVerb(damage) + " " + tapestry.world.getEntity(foe).name + ".";
    return result;
});
