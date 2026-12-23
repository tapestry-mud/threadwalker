// What every playthrough shares: a fresh hero, an admin to skip the level grind, steps
// that report as they go, and walking by exits.
//
//   node tests/playthrough/<route>.mjs [port] [adminName] [adminPassword]
//   PLAY_VERBOSE=1 prints everything the hero reads.
//
// The village must be running, and its server.yaml needs a seeded admin. In a private
// copy (Stage.ps1 -Dest <folder> -TelnetPort 40991) change the admin block to:
//
//   admin:
//     handle: "Overseer"
//     email: "overseer@example.test"
//     password: "overseer-local-1"
//
// The admin is created on first boot. Never put a real password in a committed file.
import { Player, sleep } from "./telnet.mjs";

export { sleep };

// A finished quest is announced in a panel: the title, then "Quest Complete" on the same
// row. Match the two in either order so a change of frame does not break a route.
export function questDone(title) {
    const name = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(name + "[\\s|]*Quest Complete|Quest Complete[\\s\\S]*" + name);
}

export async function openRoute(prefix) {
    const port = Number(process.argv[2] || 40991);
    const adminName = process.argv[3] || "Overseer";
    const adminPassword = process.argv[4] || "overseer-local-1";
    const verbose = process.env.PLAY_VERBOSE === "1";
    // PLAY_AS=<name> plays an existing character made by an earlier run.
    const name = process.env.PLAY_AS || prefix + Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 6);

    const hero = new Player({ port, log: text => { if (verbose) { process.stdout.write(text); } } });
    const admin = new Player({ port });
    let passed = 0;
    let adminIn = false;

    function finish(code) {
        hero.close();
        admin.close();
        process.exit(code);
    }

    async function step(title, run) {
        const started = Date.now();
        try {
            await run();
            passed++;
            console.log("ok   " + title + "  (" + ((Date.now() - started) / 1000).toFixed(1) + "s)");
        } catch (error) {
            console.log("FAIL " + title + "\n" + error.message);
            finish(1);
        }
    }

    async function walk(...directions) {
        for (const direction of directions) {
            await hero.say(direction, /\[Exits:/, { what: "a room after going " + direction });
        }
        await hero.settle(250);
    }

    // Name, email, password, password again. Resolves once the first chapter is offered.
    async function arrive() {
        await hero.expect(/Speak your name/);
        await hero.say(name, /Email:/);
        await hero.say(name.toLowerCase() + "@example.test", /assword/i);
        hero.send("playthrough-1");
        await sleep(400);
        hero.send("playthrough-1");
        await hero.expect(/New Quest: A Place in the First Dance/, { timeout: 20000 });
        await hero.settle(600);
    }

    // An existing character coming back: name, then password.
    async function comeBack() {
        await hero.expect(/Speak your name/);
        await hero.say(name, /assword/i);
        hero.send("playthrough-1");
        await hero.expect(/\[Exits:/, { timeout: 20000, what: "the room after logging in" });
        await hero.settle(800);
    }

    // The one thing the admin is for: experience, so a route does not grind to level 5.
    async function levelTo(level) {
        if (!adminIn) {
            await admin.expect(/Speak your name/);
            await admin.say(adminName, /assword/i);
            admin.send(adminPassword);
            await admin.settle(1200);
            adminIn = true;
        }
        for (let grants = 0; grants < 12; grants++) {
            const card = await hero.ask("tradecraft");
            const current = /Level (\d+)/.exec(card);
            if (current && Number(current[1]) >= level) { return; }
            await admin.say("grant player xp " + name + " 400 combat", /Granted 400 XP/);
            await sleep(300);
        }
        throw new Error("Still below level " + level + " after twelve grants.");
    }

    function done() {
        console.log("\n" + passed + " steps passed as " + name + ".");
        finish(0);
    }

    await hero.connect();
    await admin.connect();
    return { hero, name, step, walk, arrive, comeBack, levelTo, done };
}
