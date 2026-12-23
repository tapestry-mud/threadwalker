// What the engine cannot check for Brackenford at boot.
//
// The engine's quest validator already stops a boot when a quest names an NPC, item,
// room, quest or ability that does not exist. These tests cover what it cannot see:
// whether a player can walk to the things a quest names, and whether the few lines of
// script that remain agree with the quest files. Whether the village plays is checked
// by the telnet routes in tests/playthrough.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const yaml = require("js-yaml");
const base = path.join(__dirname, "../brackenford");
const prefix = "tapestry-mud-threadwalker:";
const read = name => fs.readFileSync(path.join(base, name), "utf8");
const doc = name => yaml.safeLoad(read(name));
const full = id => id.includes(":") ? id : prefix + id;

function files(dir, found = []) {
    for (const entry of fs.readdirSync(path.join(base, dir), { withFileTypes: true })) {
        const child = dir + "/" + entry.name;
        if (entry.isDirectory()) { files(child, found); }
        else if (entry.name.endsWith(".yaml")) { found.push(child); }
    }
    return found;
}

const questFiles = files("quests").filter(name => !/\/(items|mobs|rooms)\//.test(name));
const quests = questFiles.map(doc).filter(q => !q.kind || q.kind === "quest");
const objectives = quest => (quest.stages || []).flatMap(stage => stage.objectives || []);

function world() {
    const entities = new Map(), rooms = new Map();
    // Entities live in rooms, items and mobs folders, under an area or inside a quest folder.
    const sources = [...files("areas"), ...files("quests")].filter(name => /\/(items|mobs|rooms)\//.test(name));
    for (const name of sources) {
        const entity = doc(name);
        expect(entities.has(entity.id)).toBe(false);
        entities.set(entity.id, entity);
        if (/\/rooms\//.test(name)) { rooms.set(entity.id, entity); }
    }
    const reachable = new Set([doc("server.yaml").game.spawn_room]);
    const people = new Set();
    const inverse = { north: "south", south: "north", west: "east", east: "west" };
    for (const roomId of reachable) {
        const room = rooms.get(roomId);
        for (const [dir, target] of Object.entries(room.exits)) {
            expect(rooms.get(target).exits[inverse[dir]]).toBe(roomId);
            reachable.add(target);
        }
        for (const { mob } of room.spawns || []) {
            expect(entities.get(mob).type).toBe("npc");
            people.add(mob);
        }
    }
    return { entities, rooms, reachable, people };
}

test("Greyback teaches both counters at the opening", () => {
    const p = doc("areas/greenwood/mobs/greyback.yaml").properties;
    expect(p.swell_tell).toBe("full");
    for (const line of ["swell_line1", "swell_line2"]) {
        const cue = p[line + "_tell_full"];
        expect(cue).toContain("An opening!");
        expect(cue).toContain("<tw.command>" + p[line + "_counter"].toUpperCase() + "</tw.command>");
    }
});

test("every room can be walked to from the spawn, and every exit leads back", () => {
    const { rooms, reachable } = world();
    expect(reachable.size).toBe(rooms.size);
});

test("a player can walk to everyone and everywhere a quest names", () => {
    const { reachable, people } = world();
    expect(quests.length).toBeGreaterThanOrEqual(11);
    for (const quest of quests) {
        if (quest.giver) { expect([quest.id, people.has(full(quest.giver))]).toEqual([quest.id, true]); }
        if (quest.offer && quest.offer.enter) { expect([quest.id, reachable.has(full(quest.offer.enter))]).toEqual([quest.id, true]); }
        for (const goal of objectives(quest)) {
            if (goal.npc) { expect([quest.id, goal.id, people.has(full(goal.npc))]).toEqual([quest.id, goal.id, true]); }
            if (goal.room) { expect([quest.id, goal.id, reachable.has(full(goal.room))]).toEqual([quest.id, goal.id, true]); }
            if (goal.type === "visit") { expect([quest.id, goal.id, reachable.has(full(goal.target))]).toEqual([quest.id, goal.id, true]); }
        }
    }
});

test("an item a player must collect is carried by a mob that spawns", () => {
    const { entities, rooms } = world();
    const spawned = new Set([...rooms.values()].flatMap(room => (room.spawns || []).map(spawn => spawn.mob)));
    const dropped = new Set([...spawned].flatMap(mob => entities.get(mob).equipment || []));
    for (const quest of quests) {
        for (const goal of objectives(quest).filter(o => o.type === "collect")) {
            expect([quest.id, goal.id, dropped.has(full(goal.target))]).toEqual([quest.id, goal.id, true]);
        }
    }
});

test("an objective a script must record names a milestone the script records", () => {
    const script = read("scripts/harvest.js");
    for (const quest of quests) {
        for (const goal of objectives(quest).filter(o => o.type === "milestone")) {
            expect(script).toContain('prefix + "' + quest.id + '","' + goal.id + '"');
        }
    }
});

describe("the trades", () => {
    const tradeQuests = quests.filter(q => q.choice === "apprenticeship");
    const classes = {};
    let command;
    let options = [];
    const sent = [];
    const tapestry = {
        races: { register() {} },
        classes: { register: def => { classes[def.id] = def; } },
        commands: { register: def => { command = def; } },
        progression: { getLevel: () => 5 },
        world: { getProperty: () => "villager", getRoomName: id => id },
        quests: { getChoice: () => options, isCompleted: () => true }
    };
    const source = read("scripts/classes.js").replace(/^import .*;$/gm, "").replace(/^export /gm, "");
    const { trades } = vm.runInNewContext(source + "\n({trades})", { tapestry });

    test("the script's trade table and the trade quests describe the same three trades", () => {
        expect(doc("quests/trades/choice.yaml")).toMatchObject({ kind: "choice", id: "apprenticeship", pick: "one" });
        expect(tradeQuests.map(q => q.id).sort()).toEqual(trades.map(t => t.key).sort());
        for (const trade of trades) {
            const quest = tradeQuests.find(q => q.id === trade.key);
            const accept = Object.assign({}, ...quest.on_accept);
            expect(accept.class).toBe(trade.key);
            expect(Object.keys(accept.learn).sort()).toEqual([trade.skill, trade.passive].sort());
            expect(classes[trade.key].path.map(step => step.ability_id).sort()).toEqual([trade.skill, trade.passive].sort());
            expect(quest.offer.say).toBe("accept " + trade.key);
            expect(quest.prereqs.quests_completed).toEqual([trade.task]);
            expect(quest.prereqs.level).toEqual({ combat: 5 });
            expect(quest.abandonable).toBe(false);
        }
    });

    test("TRADECRAFT shows the words for an open trade and nothing for a closed one", () => {
        options = [
            { id: prefix + "fighter", say: "accept fighter", status: "open" },
            { id: prefix + "hunter", say: "accept hunter", status: "locked" },
            { id: prefix + "scholar", say: "accept scholar", status: "closed" }
        ];
        command.handler({ entityId: "p", send: text => sent.push(text) });
        const lines = sent.at(-1).split("\r\n");
        expect(lines.find(line => line.includes("bash"))).toContain("<tw.command>SAY ACCEPT FIGHTER</tw.command>");
        expect(lines.find(line => line.includes("peek"))).toContain("Ready at level 5");
        expect(lines.find(line => line.includes("cure light")).trim()).toBe("cure light and shield");
    });
});
