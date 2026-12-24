// Checks that a quest log survives leaving. Run it twice around a server restart:
//
//   node tests/playthrough/return-route.mjs 40991            leaves a character mid-errand
//   (restart the village)
//   PLAY_AS=<name it printed> node tests/playthrough/return-route.mjs 40991
//
// The first run also quits and logs back in without a restart.
import { openRoute, questDone } from "./route.mjs";

const returning = Boolean(process.env.PLAY_AS);
const { hero, name, step, walk, arrive, comeBack, done } = await openRoute("Wren");

async function expectMidErrand() {
    const quests = await hero.ask("quests");
    if (!/A Place in the First Dance/.test(quests)) { throw new Error("The main chapter is gone:\n" + quests); }
    if (!/\[done\] At the watermill, PRY HOOP/.test(quests)) { throw new Error("The hoop step is not remembered:\n" + quests); }
    if (!/\[0\/1\] GIVE HOOP TO GARRICK/.test(quests)) { throw new Error("The delivery step is wrong:\n" + quests); }
    if ((quests.match(/A Place in the First Dance  \(main\)/g) || []).length !== 1) { throw new Error("The chapter is listed twice:\n" + quests); }
}

if (!returning) {
    await step("a new character takes the wheel errand and fetches the hoop", async () => {
        await arrive();
        await walk("e");
        await hero.say("hold tongs", /New Quest: A Crooked Nail/);
        await walk("w", "w", "w");
        await hero.say("pry hoop", /GIVE HOOP TO GARRICK/i);
        await expectMidErrand();
    });

    await step("quitting and logging back in keeps the quest log, with no second offer", async () => {
        hero.send("quit");
        await hero.settle(1500);
        hero.close();
        Object.assign(hero, { socket: null, text: "", mark: 0 });
        await hero.connect();
        await comeBack();
        if (/New Quest:/.test(hero.text)) { throw new Error("A quest was offered again on login:\n" + hero.text.slice(-1500)); }
        await expectMidErrand();
    });

    console.log("\nLeft " + name + " at the watermill with the hoop. Restart the village, then:\n  PLAY_AS=" + name + " node tests/playthrough/return-route.mjs " + hero.port);
    done();
}

await step("after a restart the character still holds the errand and the hoop", async () => {
    await comeBack();
    if (/New Quest:/.test(hero.text)) { throw new Error("A quest was offered again after the restart:\n" + hero.text.slice(-1500)); }
    await expectMidErrand();
    const pack = await hero.ask("inventory");
    if (!/hoop/i.test(pack)) { throw new Error("The hoop did not survive the restart:\n" + pack); }
});

await step("the errand still pays out after the restart", async () => {
    await walk("e", "e", "e");
    await hero.say("give hoop to garrick", questDone("A Crooked Nail"));
    if (!/105 XP/.test(hero.recent)) { throw new Error("The reward is wrong after a restart:\n" + hero.recent); }
    const after = await hero.ask("hold tongs");
    if (/New Quest/.test(after)) { throw new Error("The finished errand was offered again:\n" + after); }
});

done();
