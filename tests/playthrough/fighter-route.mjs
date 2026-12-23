// Plays the README's "Fighter route" from a fresh character through the first reel,
// against a running village. It reads what the game says and answers it, the way a
// player would. An admin is used for one thing only: skipping the grind to level 5.
//
//   node tests/playthrough/fighter-route.mjs [port] [adminName] [adminPassword]
//
// Start the village first. Brackenford's Stage.ps1 takes -Dest and -TelnetPort for a
// private copy, and the admin block in that copy's server.yaml seeds the admin.
import { openRoute, sleep } from "./route.mjs";

const { hero, step, walk, arrive, levelTo, done } = await openRoute("Nail");

// One drill: start it, read which counter the telegraph asks for, answer in the window.
async function drill() {
    for (let attempt = 1; attempt <= 6; attempt++) {
        hero.send("attack dummy");
        const opening = await hero.expect(/An opening! \[(\w+)\]/, { timeout: 30000, what: "the dummy's opening" });
        hero.send(opening[1]);
        const result = await hero.expect(/Right on the beat|spring resets|Good timing|Watch for An opening/, { timeout: 30000, what: "the drill result" });
        if (/Right on the beat/.test(result[0])) { await hero.settle(600); return; }
        await sleep(1500);
    }
    throw new Error("Six drills without a clean counter.");
}

await step("a new character arrives and is handed the first chapter", async () => {
    await arrive();
    await hero.say("wear knife", /wield|wear|ready/i);
});

await step("Garrick offers the wheel errand on SAY WORK", async () => {
    await walk("e");
    await hero.say("say work", /New Quest: A Crooked Nail/);
    if (!/Mill cart threw a wheel/.test(hero.recent)) { throw new Error("Garrick's offer line is missing."); }
});

await step("the miller hands over the hoop on SAY WHEEL", async () => {
    await walk("w", "w", "w");
    await hero.say("say wheel", /You pack the hoop/);
});

await step("giving the hoop to Garrick pays the sword, gold and experience", async () => {
    await walk("e", "e", "e");
    await hero.say("give hoop to garrick", /Quest Complete.*A Crooked Nail/s);
    if (!/105 XP/.test(hero.recent)) { throw new Error("The errand did not report 105 experience."); }
    const pack = await hero.ask("inventory");
    if (!/sword/i.test(pack)) { throw new Error("No sword in the pack:\n" + pack); }
    await hero.say("remove knife", /remove|stop/i);
    await hero.say("wear sword", /wield|wear/i);
});

await step("a clean counter on the dummy teaches Kick", async () => {
    await hero.say("e", /New Quest: Right on the Beat/);
    await drill();
    await hero.expect(/You learn Kick/, { what: "the Kick lesson reward" }).catch(async () => {
        const skills = await hero.ask("skills");
        if (!/kick/i.test(skills)) { throw new Error("Kick was not learned:\n" + skills); }
    });
});

await step("two hits in a row at the archery field win the ribbon", async () => {
    await walk("w", "w", "n");
    await hero.say("w", /New Quest: The Red Crow/);
    hero.send("shoot");
    for (let shots = 0; shots < 40; shots++) {
        const board = await hero.expect(/(left|middle|right) red/, { what: "the red crow's position" });
        hero.send("shoot " + board[1]);
        await sleep(350);
        if (/red harvest ribbon/.test(hero.recent)) { break; }
    }
    await hero.expect(/Quest Complete.*The Red Crow/s, { what: "the archery quest completing" });
    const quests = await hero.ask("quests");
    if (!/A Place in the First Dance/.test(quests)) { throw new Error("The main chapter is missing after archery:\n" + quests); }
});

await step("Garrick refuses an apprentice below level 5", async () => {
    await walk("e", "s", "e");
    await hero.say("say accept fighter", /reach level 5 first/);
});

await step("an admin skips the grind to level 5", async () => { await levelTo(5); });

await step("SAY ACCEPT FIGHTER makes a Fighter and starts the lesson", async () => {
    await hero.say("say accept fighter", /You are a Fighter/);
    await hero.expect(/New Quest: Apprentice to Garrick/);
    const card = await hero.ask("tradecraft");
    if (!/Your trade/.test(card)) { throw new Error("TRADECRAFT does not show the trade:\n" + card); }
    hero.send("say accept fighter");
    await hero.settle(500);
    const quests = await hero.ask("quests");
    if (!/Apprentice to Garrick[\s\S]*?clean counter/i.test(quests)) {
        throw new Error("The trade lesson is missing:\n" + quests);
    }
});

await step("a second trade is closed once one is taken", async () => {
    await walk("w", "n", "n");
    const lodge = await hero.ask("say accept hunter");
    if (!/already taken an apprenticeship/.test(lodge)) {
        // Lysa may be elsewhere on the map. The closed state still has to hold.
        const card = await hero.ask("tradecraft");
        if (/SAY ACCEPT HUNTER/.test(card)) { throw new Error("Hunter is still on offer:\n" + card); }
    }
    await hero.say("recall", /\[Exits:/).catch(() => {});
});

// A real fight: answer every opening the wolf gives, and keep trying BASH between them.
async function fightWolf() {
    let cursor = hero.text.length;
    const deadline = Date.now() + 180000;
    hero.send("attack wolf");
    let lastBash = 0;
    while (Date.now() < deadline) {
        await sleep(200);
        const fresh = hero.text.slice(cursor);
        if (/You have slain/.test(fresh)) { return hero.text.slice(hero.mark); }
        if (/You have been killed|You are dead/i.test(fresh)) { throw new Error("The wolf won.\n" + fresh.slice(-1200)); }
        const opening = /An opening! \[(\w+)\]/.exec(fresh);
        if (opening) {
            cursor += opening.index + opening[0].length;
            hero.socket.write(opening[1] + "\r\n");
            continue;
        }
        if (Date.now() - lastBash > 4000) {
            lastBash = Date.now();
            hero.socket.write("bash wolf\r\n");
        }
    }
    throw new Error("The wolf fight ran three minutes without a kill.\n" + hero.text.slice(-1500));
}

await step("the lesson's first stage is a clean counter on the dummy", async () => {
    await walk("recall").catch(() => {});
    await walk("e", "e");
    await drill();
    await hero.expect(/Drive through me/, { what: "Garrick's second lesson text" });
    const quests = await hero.ask("quests");
    if (!/Land a BASH in a real fight/.test(quests)) { throw new Error("The lesson did not move to its second stage:\n" + quests); }
});

await step("a BASH on the wolf finishes the lesson, and the kill drops the pelt", async () => {
    await walk("w", "w", "n", "n", "n", "n", "n");
    const fight = await fightWolf();
    if (!/Quest Complete.*Apprentice to Garrick/s.test(fight)) { throw new Error("The lesson did not complete on BASH:\n" + fight.slice(-2500)); }
    await hero.settle(800);
    await hero.say("get pelt from corpse", /You get/i);
    const quests = await hero.ask("quests");
    if (!/Visit Market Row/.test(quests)) { throw new Error("The chapter did not notice the pelt:\n" + quests); }
});

await step("selling the pelt on Market Row finishes the harvest list", async () => {
    const before = hero.text.length;
    await walk("s", "s", "s", "s", "s", "s");
    await hero.say("sell pelt", /You sell/i);
    // Reaching Market Row is the last item on the list, so the invitation lands on arrival.
    if (!/Lantern Floor/.test(hero.text.slice(before))) { throw new Error("No invitation to the reel:\n" + hero.text.slice(before).slice(-1500)); }
    const quests = await hero.ask("quests");
    if (!/Next: Dance the first reel/.test(quests)) { throw new Error("QUESTS does not lead with the reel:\n" + quests); }
});

await step("REEL on the Lantern Floor completes the first chapter", async () => {
    await walk("s", "e");
    await hero.say("reel", /Quest Complete.*A Place in the First Dance/s);
    if (!/You put my name down/.test(hero.recent)) { throw new Error("The reel scene is missing."); }
    const quests = await hero.ask("quests");
    if (!/The Lamp Under the Flowers/.test(quests) || /First Dance/.test(quests)) { throw new Error("The main line did not advance to the lamp:\n" + quests); }
    const again = await hero.ask("reel");
    if (!/This time you know the steps/.test(again)) { throw new Error("A second reel did not get the short version:\n" + again); }
});

done();
