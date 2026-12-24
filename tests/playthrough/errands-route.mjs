// Plays the four errands the Fighter route skips, then takes the Hunter trade and checks
// that the other trades close. Every errand is a quest folder with no script behind it,
// so this is the check that offers, fetch verbs, deliveries and rewards work as written.
//
//   node tests/playthrough/errands-route.mjs [port] [adminName] [adminPassword]
import { openRoute, questDone } from "./route.mjs";

const { hero, step, walk, arrive, levelTo, done } = await openRoute("Burr");

async function expectQuestDone(title, reward) {
    await hero.expect(questDone(title), { what: title + " completing" });
    if (!reward.test(hero.recent)) { throw new Error(title + " did not pay " + reward + ":\n" + hero.recent); }
}

await step("a new character arrives and is handed the first chapter", arrive);

await step("LIFT SACK starts the barley errand, and the miller pays for it", async () => {
    await walk("w", "w", "s", "s");
    await hero.say("lift sack", /New Quest: A Father's Favor/);
    if (!/You hoist the barley/.test(hero.recent)) { throw new Error("No sack handed over:\n" + hero.recent); }
    await walk("n", "n");
    hero.send("give sack to miller");
    await expectQuestDone("A Father's Favor", /85 XP/);
    const pack = await hero.ask("inventory");
    if (!/boots/i.test(pack)) { throw new Error("No boots in the pack:\n" + pack); }
});

await step("TRACK works only at the ford, and only once", async () => {
    await walk("e", "e", "n", "n");
    await hero.say("pet hound", /New Quest: Four Toes/);
    const early = await hero.ask("track");
    if (/GIVE CAST TO LYSA/i.test(early)) { throw new Error("TRACK worked at the lodge:\n" + early); }
    await walk("n", "n", "w");
    await hero.say("track", /GIVE CAST TO LYSA/i);
    const again = await hero.ask("track");
    if (/GIVE CAST TO LYSA/i.test(again)) { throw new Error("TRACK handed out a second cast:\n" + again); }
    await walk("e", "s", "s");
    hero.send("give cast to lysa");
    await expectQuestDone("Four Toes", /110 XP/);
});

await step("Lysa refuses a Hunter below level 5", async () => {
    await hero.say("say accept hunter", /reach level 5 first/);
});

await step("RUB STONE at the cemetery, and Merrin pays for the rubbing", async () => {
    await walk("s", "s");
    await hero.say("share apple", /New Quest: Three Letters/);
    await walk("n", "n", "e", "e");
    await hero.say("read marker", /take the letters home/i);
    await walk("w", "w", "s", "s");
    await hero.say("share apple", /Lay paper/i);
    await walk("e");
    await hero.say("take charcoal", /willow charcoal/i);
    await walk("w", "w", "w");
    await hero.say("borrow paper", /Time to try the stone/i);
    await walk("e", "e", "n", "n", "e", "e");
    await hero.say("rub stone", /GIVE RUBBING TO MERRIN/i);
    await walk("w", "w", "s", "s");
    hero.send("give rubbing to merrin");
    await expectQuestDone("Three Letters", /90 XP/);
});

await step("PICK APPLES at the orchard, and Pip pays eighteen gold", async () => {
    await walk("s", "s");
    await hero.say("take basket", /New Quest: Sharp Enough/);
    // Typed as one chained line, the way a player who knows the route would.
    await walk("n");
    await hero.say("w;pick apples", /GIVE APPLES TO PIP/i);
    await hero.settle(300);
    await walk("e", "s");
    hero.send("give apples to pip");
    await expectQuestDone("Sharp Enough", /18 gold/);
    const after = await hero.ask("take basket");
    if (!/Save your feet for the dance/.test(after)) { throw new Error("Pip has no line for finished work:\n" + after); }
});

await step("an admin skips the grind to level 5", async () => { await levelTo(5); });

await step("SAY ACCEPT HUNTER makes a Hunter with Peek", async () => {
    await walk("n", "n", "n", "n");
    await hero.say("say accept hunter", /You are a Hunter/);
    const skills = await hero.ask("skills");
    if (!/peek/i.test(skills)) { throw new Error("Peek was not learned:\n" + skills); }
    const quests = await hero.ask("quests");
    if (!/PEEK POACHER/.test(quests)) { throw new Error("The trade lesson is missing:\n" + quests); }
});

await step("Merrin turns away a Hunter who asks to be a Scholar", async () => {
    await walk("s", "s");
    await hero.say("say accept scholar", /already taken an apprenticeship/);
    const card = await hero.ask("tradecraft");
    if (/SAY ACCEPT/.test(card)) { throw new Error("A trade is still on offer:\n" + card); }
});

done();
