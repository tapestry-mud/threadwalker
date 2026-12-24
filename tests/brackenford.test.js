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
const base = path.join(__dirname, "..");
const prefix = "tapestry-mud-threadwalker:";
const read = name => fs.readFileSync(path.join(base, name), "utf8");
const doc = name => yaml.safeLoad(read(name));
const full = id => id.includes(":") ? id : prefix + id;

function files(dir, found = [], extension = ".yaml") {
    for (const entry of fs.readdirSync(path.join(base, dir), { withFileTypes: true })) {
        const child = dir + "/" + entry.name;
        if (entry.isDirectory()) { files(child, found, extension); }
        else if (entry.name.endsWith(extension)) { found.push(child); }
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
    const script = files("scripts", [], ".js").map(read).join("\n");
    for (const quest of quests) {
        for (const goal of objectives(quest).filter(o => o.type === "milestone")) {
            expect(script).toContain('prefix + "' + quest.id + '","' + goal.id + '"');
        }
    }
});

test("the minimap key fits the terminal, stays visual and toggles per player", () => {
    const commands = {}, events = {}, props = new Map(), output = [];
    const grid = "            [ ]\r\n             |\r\n[ ]-[ ]-[ ]-[*]-[^]-[v]\r\n             |\r\n            [%]";
    let width = 80;
    const tapestry = {
        ui: {width: () => width},
        commands: {register: def => commands[def.name] = def},
        events: {on: (key, fn) => events[key] = fn},
        interactions: {register() {}},
        world: {
            getProperty: (id,k) => k === "village_map_opened" || props.get(id+k),
            setProperty: (id,k,v) => props.set(id+k,v),
            renderAreaMap: () => grid + "\r\n ! builder note",
            sendVisual: (_, text) => {
                expect(text.startsWith("\r\n")).toBe(true);
                expect(text.endsWith("\r\n\r\n")).toBe(true);
                output.push(text.slice(2, -4).replace(/<[^>]+>/g, ""));
            }
        }
    };
    vm.runInNewContext(read("scripts/map.js").replace(/^import .*;$/gm, ""), {tapestry, prefix});
    const actor = {entityId:"p", roomId:full("green"), send:jest.fn()};
    const run = value => commands.minimap.handler(actor, {value});
    run("on");
    const wide = output.at(-1).split("\r\n");
    expect(wide).toHaveLength(5);
    expect(wide[2]).toContain("[v]     W --+-- E");
    expect(wide[0]).toContain("[*] You");
    for (width of [48, 40, 25]) {
        events["room.described"]({sourceEntityId:"p", roomId:actor.roomId});
        expect(output.at(-1)).toContain("W --+-- E");
        expect(output.at(-1).split("\r\n").every(row => row.length < width)).toBe(true);
    }
    run("legend off");
    expect(output.at(-1)).toBe(grid);
    commands.minimap.handler({...actor, entityId:"friend"}, {value:"on"});
    expect(output.at(-1)).toContain("[*] You");
    run("legend");
    expect(output.at(-1)).toContain("[*] You");
    expect(actor.send.mock.calls.flat().join("")).not.toContain("[*]");
});

describe("local festival actions", () => {
    function load(file) {
        const actions = {}, events = {};
        const tapestry = {
            interactions: { register: a => { actions[a.verb || a.command] = a; } },
            events: { on: (key, fn) => { events[key] = fn; } },
            world: { sendToRoom: jest.fn(), sendToRoomExcept: jest.fn(), setProperty: jest.fn() },
            quests: { recordMilestone: jest.fn(), isCompleted: () => false },
            combat: { tryExtendWindow: jest.fn() }
        };
        const say = jest.fn();
        vm.runInNewContext(read("scripts/" + file + ".js").replace(/^import .*;$/gm, ""),
            { tapestry, prefix, say, cmd: s => s.toUpperCase() });
        return { actions, events, tapestry, say };
    }

    test("only SHOOT is listed at the field, and two correct shots earn a ribbon", () => {
        const {actions, tapestry, say} = load("harvest");
        const player = { entityId: "archer" };
        expect(actions.shoot.room).toBe(full("field"));
        for (const side of ["left", "middle", "right"]) {
            expect(actions["shoot " + side]).toMatchObject({room: full("field"), hint: "never"});
        }
        actions.shoot.handler(player);
        for (let shot = 0; shot < 2; shot++) {
            const side = say.mock.calls.at(-1)[1].match(/(left|middle|right) red/)[1];
            actions["shoot " + side].handler(player);
        }
        expect(tapestry.quests.recordMilestone).toHaveBeenCalledWith("archer", full("archery"), "ribbon");
        expect(actions.reel.room).toBe(full("dance"));
        expect(actions.reel.when(player)).toContain("ribbon");
        tapestry.quests.isCompleted = () => true;
        tapestry.world.getProperty = () => "fighter";
        expect(actions.reel.when(player)).toBe(true);
    });

    test("the keeper's target cannot knock for themselves during the wind-up", () => {
        const {actions, events, tapestry} = load("ferry");
        const roomId = full("arch");
        expect(actions.knock).toMatchObject({room:roomId, pace:"free", hint:"never"});
        tapestry.world.getEntityRoomId = () => roomId;
        tapestry.world.getProperty = () => full("keeper");
        tapestry.world.getEntity = () => ({name:"Mallek"});
        events["combat.swell.telegraph"]({roomId, sourceEntityId:"boss", data:{firstBeat:true, targetId:"p"}});
        actions.knock.handler({roomId, entityId:"p", send:jest.fn()});
        expect(tapestry.combat.tryExtendWindow).not.toHaveBeenCalled();
        actions.knock.handler({roomId, entityId:"friend", send:jest.fn()});
        expect(tapestry.combat.tryExtendWindow).toHaveBeenCalledWith("boss", 20);
    });
});

describe("the trades", () => {
    const tradeQuests = quests.filter(q => q.choice === "apprenticeship");
    const classes = {};
    const events = {};
    const send = jest.fn();
    let command;
    let options = [];
    const sent = [];
    const tapestry = {
        races: { register() {} },
        events: { on: (name, handler) => { events[name] = handler; } },
        classes: { register: def => { classes[def.id] = def; } },
        commands: { register: def => { command = def; } },
        progression: { getLevel: () => 5 },
        world: { send, getProperty: () => "villager", getRoomName: id => id },
        quests: { getChoice: () => options, getState: () => ({ active: [] }), isCompleted: () => true }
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
            expect(quests.find(q => q.id === trade.task).offer.verb).toBe(trade.start);
            expect(quest.offer.say).toBe("accept " + trade.key);
            expect(quest.prereqs.quests_completed).toEqual([trade.task]);
            expect(quest.prereqs.level).toEqual({ combat: 5 });
            expect(quest.abandonable).toBe(false);
        }
    });

    test("only the local mentor offers an open apprenticeship to the player looking", () => {
        options = tradeQuests.map(q => ({ id: full(q.id), say: q.offer.say, status: "open" }));
        for (const trade of trades) {
            send.mockClear();
            events["room.described"]({ sourceEntityId: "p", roomId: full(trade.room) });
            expect(send).toHaveBeenCalledTimes(1);
            const [recipient, message] = send.mock.calls[0];
            expect(recipient).toBe("p");
            expect(message).toContain(trade.mentor);
            expect(message).toContain("<tw.command>SAY ACCEPT " + trade.key.toUpperCase() + "</tw.command>");
        }
    });

    test("the mentor leaves errand prompts to contextual interactions", () => {
        send.mockClear();
        for (const status of ["locked", "active", "done", "closed"]) {
            options = [{ id: full("fighter"), status }];
            events["room.described"]({ sourceEntityId: "p", roomId: full("smithy") });
        }
        expect(send).not.toHaveBeenCalled();
    });

    test("TRADECRAFT gives the local action until the errand is underway", () => {
        options = trades.map(t => ({ id: full(t.key), status: "locked" }));
        const completed = jest.spyOn(tapestry.quests, "isCompleted").mockReturnValue(false);
        jest.spyOn(tapestry.quests, "getState").mockReturnValueOnce({ active: [{ questId: full("wheel") }] });
        command.handler({ entityId: "p", send: text => sent.push(text) });
        completed.mockRestore();
        tapestry.quests.getState.mockRestore();
        const lines = sent.at(-1).split("\r\n");
        expect(lines.find(line => line.includes("bash"))).toContain("QUESTS");
        expect(lines.find(line => line.includes("peek"))).toContain("PET HOUND");
        expect(lines.find(line => line.includes("cure light"))).toContain("SHARE APPLE");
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
