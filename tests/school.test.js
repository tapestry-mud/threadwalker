const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Run the pack hooks with the small subset of Jint bindings each uses.
function load(file, tapestry, imports = {}) {
    const source = fs.readFileSync(path.join(__dirname, "../scripts", file), "utf8");
    const scope = { tapestry, ...imports };
    vm.runInNewContext(source.replace(/^import .*;$/gm, "").replace(/^export /gm, ""), scope);
    return scope;
}

function guide(room, abilities = { getProficiency: () => null }) {
    const lines = [];
    let say;
    load("mobs/corridor-guide.js", {
        abilities,
        mobs: { registerScript: (_, hooks) => { say = hooks.onSay; },
            command: (_, line) => lines.push(line) },
        world: { send: (_, line) => lines.push(line) }
    }, { nextHunt: () => "ENTER FORGE", frontierRoomFor: () => "tapestry-mud-threadwalker:corridor-" + room });
    return (text, entityId = "one") => {
        say({}, { entityId }, text);
        return lines.pop();
    };
}

test("directions distinguish a first visit from a completed corridor", () => {
    expect(guide("school")("next")).toMatch(/DOWN.*ENTER DOOR/);
    expect(guide("hall")("how far")).toMatch(/ENTER FORGE[\s\S]*TAPESTRY/);
    expect(guide("hall", { getProficiency: () => 25 })("next")).toContain("ATTACK DUMMY");
    expect(guide("later")("lost")).toMatch(/RECALL/);
});

test("the guide points to the combat command instead of simulating counters in chat", () => {
    expect(guide("school")("practice")).toContain("<tw.command>ATTACK DUMMY</tw.command>");
});

test.each([true, false])("school cues work when the player attacks first = %s", playerFirst => {
    const entities = {
        hero: { oracle_active_run: "run|normal|entry", oracle_run_template: "school" },
        boss: { swell_window: "telegraph-rung", swell_line1_counter: "sidestep", swell_line2_counter: "brace" }
    };
    let engage;
    load("oracle/school-counters.js", {
        events: { on: (_, callback) => { engage = callback; } },
        world: {
            getProperty: (id, key) => entities[id][key],
            setProperty: (id, key, value) => { entities[id][key] = value; }
        }
    }, { SCHOOL_TEMPLATE: "school" });
    const evt = {
        sourceEntityId: playerFirst ? "hero" : "boss",
        targetEntityId: playerFirst ? "boss" : "hero",
        data: playerFirst ? { targetName: "the cutter" } : { attackerName: "the cutter" }
    };
    engage({ ...evt, roomId: "oracle-run:other-entry" });
    expect(entities.boss.swell_line1_tell_full).toBeUndefined();
    engage({ ...evt, roomId: "oracle-run:run-1" });
    expect(entities.boss.swell_line1_tell_full).toMatch(/The cutter.*STRIKE.*Wait.*SIDESTEP/);
    expect(entities.boss.swell_line2_tell_full).toMatch(/SLAM.*Wait.*BRACE/);
});

test("one manual per school run, including a replay with the same slug", () => {
    const properties = { oracle_active_run: "run|normal|entry", oracle_run_template: "other" };
    const placeEntity = jest.fn();
    let move;
    const school = load("oracle/school-book.js", {
        events: { on: (_, handler) => { move = toRoom => handler({ data: { entityId: "p", toRoom } }); } },
        abilities: { getProficiency: () => null },
        world: { getProperty: (_, key) => properties[key], placeEntity, sendToRoom: jest.fn() },
        items: { createFromTemplate: () => ({ id: "book" }) }
    }, { SCHOOL_TEMPLATE: "school" });
    move("oracle-run:run-1");
    properties.oracle_run_template = "school";
    move("hub");
    expect(placeEntity).not.toHaveBeenCalled();
    move("oracle-run:run-1");
    move("oracle-run:run-2");
    expect(placeEntity).toHaveBeenCalledTimes(1);
    school.beginSchoolRun("p");
    move("oracle-run:run-2");
    expect(placeEntity).toHaveBeenCalledTimes(2);
});

test.each([null, 25, 60, 81])("a clean dummy counter respects existing Kick proficiency %s", value => {
    const abilities = { getProficiency: () => value, setProficiency: jest.fn() };
    let finish;
    const send = jest.fn();
    load("oracle/training.js", {
        abilities, events: { on: (_, handler) => { finish = handler; } },
        world: { send }
    });
    // The player is the source of a finished drill. The partner's template rides in the data.
    const dummy = "tapestry-mud-threadwalker:practice-dummy";
    finish({sourceEntityId:"one", data:{success:true, templateId:"someone-else:dummy"}});
    expect(send).not.toHaveBeenCalled();
    finish({sourceEntityId:"one", data:{success:false, templateId:dummy}});
    expect(abilities.setProficiency).not.toHaveBeenCalled();
    finish({sourceEntityId:"one", data:{success:true, templateId:dummy}});
    if (value === 25) {
        expect(abilities.setProficiency).toHaveBeenCalledWith("one", "kick", 60);
    } else {
        expect(abilities.setProficiency).not.toHaveBeenCalled();
    }
    expect(send).toHaveBeenLastCalledWith("one", expect.stringContaining("<tw.command>ENTER DOOR</tw.command>"));
});

test("school victory gives directions after the return room renders", () => {
    const handlers = {};
    const send = jest.fn();
    let tick;
    load("frontier.js", {
        events: { on: (key, fn) => { handlers[key] = fn; }, publish: jest.fn() },
        world: { send, getProperty: () => "[]", setProperty: jest.fn() },
        schedule: { every: (_, fn) => { tick = fn; }, cancel: jest.fn() }
    });
    handlers["thread.earned"]({ data: { entityId: "one", templateId: "oracle-week-1352964" } });
    expect(send).not.toHaveBeenCalled();
    tick();
    expect(send).toHaveBeenCalledWith("one", expect.stringMatching(/UP.*SAY NEXT[\s\S]*Unraveling/));
});

test.each([
    [false, "door", "normal", true],
    [true, "door", "normal", true],
    [true, "hard", "unraveling", false],
    [false, "hard", null, null]
])("school door key=%s keyword=%s", (keyed, keyword, mode, shared) => {
    const startRun = jest.fn(() => true);
    const actor = { entityId: "one", roomId: "school", send: jest.fn() };
    const props = { thread_template_id: "test", band_min: 1, band_max: 1, unraveling_boost: 3 };
    const portal = load("portal.js", { world: { getProperty: (_, key) => props[key] } },
        { HALL:"hall", SCHOOL_DOOR:"school", heldThreadFor: () => keyed, startRun, SCHOOL_TEMPLATE:"test", beginSchoolRun: jest.fn() });
    portal.enterThreadPortal(actor, {id:"door"}, keyword);
    if (!mode) {
        expect(startRun).not.toHaveBeenCalled();
        expect(actor.send).toHaveBeenCalledWith(expect.stringContaining("Carry the thread"));
    } else {
        expect(startRun).toHaveBeenCalledWith(actor,"test",expect.objectContaining({min:1}),mode,"school",shared);
    }
});

test("bell cues once per wind-up and awards support only for a timely ring", () => {
    const hooks = {};
    let ring;
    const sendToRoom = jest.fn(), sendToArea = jest.fn();
    const creditPublicSupport = jest.fn();
    const tryExtendWindow = jest.fn().mockReturnValueOnce(false).mockReturnValueOnce(true)
        .mockReturnValueOnce(false).mockReturnValueOnce(true);
    load("commands/ring.js", {
        commands: { register: c => { ring = c.handler; } },
        events: { on: (n, f) => { hooks[n] = f; } },
        combat: { tryExtendWindow },
        world: { getProperty: () => "run|normal|entry", getEntity: () => ({name:"Alice"}),
            sendToRoom, sendToArea, sendToRoomExcept: jest.fn() }
    }, { oracle: { creditPublicSupport }, SCHOOL_TEMPLATE: "school" });
    const helper = { entityId:"helper", roomId:"bell", send:jest.fn() };
    const start = { templateId:"school", areaId:"run" };
    hooks["thread.shared.opened"]({data:start});
    hooks["thread.boss.spawned"]({data:{...start, bossId:"boss", roomId:"lair"}});
    hooks["thread.shared.unsealed"]({data:{...start, roomId:"bell"}});
    ring(helper,{target:"bell"});
    expect(creditPublicSupport).not.toHaveBeenCalled();
    sendToRoom.mockClear();
    for (const firstBeat of [true,false,false]) {
        hooks["combat.swell.telegraph"]({sourceEntityId:"boss",data:{firstBeat,targetId:"a"}});
    }
    expect(sendToRoom).toHaveBeenCalledTimes(1);
    expect(sendToRoom).toHaveBeenCalledWith("bell", expect.stringContaining("Alice"));
    ring(helper,{target:"bell"});
    ring(helper,{target:"bell"});
    expect(creditPublicSupport).toHaveBeenCalledTimes(1);
    ring(helper,{target:"bell"});
    expect(creditPublicSupport).toHaveBeenCalledTimes(2);
    expect(tryExtendWindow).toHaveBeenCalledWith("boss",20);
    expect(sendToArea).toHaveBeenCalledTimes(3);
    expect(sendToArea).toHaveBeenLastCalledWith("run", expect.stringContaining("bell note"), ["bell","lair"]);
});

test.each([
    [0.099,0.009,"annotated-notes",true],
    [0.10,0.01,"cutters-notes",false],
    [0.4,0.001,"cutters-notes",true]
])("independent rolls for the cutter's notes and equipment (%s, %s)", (book, gear, edition, artifact) => {
    const hooks = {}, equip = jest.fn(() => ({success:true}));
    const spawnToInventory = jest.fn(id => ({id}));
    const rolls = [book,gear,0.5];
    load("oracle/cutter-rewards.js", {
        events: { on: (n, f) => { hooks[n] = data => f({data}); } },
        items: { spawnToInventory }, equipment: { equip },
        world: { getProperty: () => "", setProperty: jest.fn(), sendToRoom: jest.fn() }
    }, { SCHOOL_TEMPLATE:"school", Math: { random: () => rolls.shift() } });
    hooks["thread.boss.spawned"]({templateId:"other", bossId:"unrelated"});
    expect(spawnToInventory).not.toHaveBeenCalled();
    hooks["thread.boss.spawned"]({templateId:"school", bossId:"cutter"});
    expect(spawnToInventory).toHaveBeenCalledWith("tapestry-mud-threadwalker:"+edition,"cutter");
    expect(equip).toHaveBeenCalledWith("cutter", "tapestry-mud-threadwalker:"+edition, "held");
    expect(equip).toHaveBeenCalledTimes(artifact ? 2 : 1);
});

test("recall moves from the Academy to town on graduation", () => {
    const world = { getProperty: jest.fn(), setProperty: jest.fn() };
    const pack = load("frontier.js", { world, events: { on: jest.fn() } });
    for (const earned of [[], [pack.SCHOOL_TEMPLATE]]) {
        world.getProperty.mockReturnValue(JSON.stringify(earned));
        pack.syncRecall("one");
        expect(world.setProperty).toHaveBeenLastCalledWith("one", "recall_room_id", earned.length ? pack.SQUARE : pack.ACADEMY);
        expect(pack.frontierRoomFor("one")).toBe(earned.length ? pack.ACADEMY : pack.SCHOOL_DOOR);
    }
});

test("the hall shortcut rejoins the shared school and returns to its door", () => {
    const startRun = jest.fn(() => true);
    const actor = { entityId: "one", roomId: "hall", send: jest.fn() };
    const portal = load("portal.js", {
        world: { getProperty: (_, key) => key === "thread_template_id" ? "shift" : null }
    }, { HALL: "hall", SCHOOL_DOOR: "door", SCHOOL_TEMPLATE: "shift",
        heldThreadFor: () => true, startRun, beginSchoolRun: jest.fn() });
    portal.enterThreadPortal(actor, {id:"fixture"}, "shift");
    expect(startRun).toHaveBeenCalledWith(actor, "shift", expect.anything(), "normal", "door", true);
});

test("the conductor replaces a lost star but never hands out a second carried copy", () => {
    const actors = {};
    const pack = { mobs: { registerScript: (id, hooks) => { actors[id.split(":")[1]] = hooks; } },
        world: { send: jest.fn(), getProperty: () => "tapestry-mud-threadwalker:paper-star" },
        inventory: { getContents: jest.fn().mockReturnValue([]) },
        items: { spawnToInventory: jest.fn().mockReturnValue({id:"star"}) },
        quests: { isActive: jest.fn().mockReturnValue(false), isCompleted: () => false } };
    load("mobs/tram.js", pack);
    const ask = () => actors.conductor.onSay({}, {entityId:"one"}, "fare");
    ask();
    expect(pack.items.spawnToInventory).not.toHaveBeenCalled();
    pack.quests.isActive.mockReturnValue(true);
    ask();
    pack.inventory.getContents.mockReturnValue([{id:"star"}]);
    ask();
    expect(pack.items.spawnToInventory).toHaveBeenCalledTimes(1);
    pack.inventory.getContents.mockReturnValue([]);
    ask();
    expect(pack.items.spawnToInventory).toHaveBeenCalledTimes(2);
});

test("counter narration varies per responder without changing the decision", () => {
    let resolve;
    const identity = { one: {class:"pack:mage"}, two: {race:"elf"}, three: {} };
    load("oracle/counter-style.js", {
        combat: { registerWindow: (_, callback) => { resolve = callback; } },
        world: { getProperty: (id, key) => identity[id]?.[key] },
        events: { on: jest.fn() }
    }, { Math: { floor: Math.floor, random: () => 0 } });
    const answer = (id, verb) => resolve({actor:{id},target:{id:"foe"},
        command:{verb},swell:{requiredCounter:"brace"}});
    expect(answer("one", "brace").narration).toContain("ward");
    expect(answer("two", "brace").narration).toContain("willow");
    expect(answer("one", "brace").narration).toContain("circle");
    for (const id of Object.keys(identity)) {
        expect(answer(id, "brace").outcome).toBe("COUNTERED");
        expect(answer(id, "sidestep").outcome).toBe("WHIFFED");
        expect(answer(id, "").outcome).toBe("WEATHERED");
    }
});

function mapFixture() {
    const commands = {}, prefs = {};
    const world = {
        renderAreaMap: jest.fn(() => "[*]-[ ]\r\n\r\n ! overlap: hidden-room-id"),
        getRoomName: () => "Waystone Square", sendVisual: jest.fn(),
        getProperty: (id, key) => prefs[id + key],
        setProperty: (id, key, value) => { prefs[id + key] = value; }
    };
    const events = {};
    load("commands/map.js", {
        world, events: { on: (key, fn) => { events[key] = fn; } },
        commands: { register: command => { commands[command.name] = command.handler; } }
    }, { SQUARE:"square", HALL:"hall", ACADEMY:"academy", chapterHere: () => null });
    const actor = { entityId:"one", roomId:"square", send:jest.fn() };
    const describe = id => events["room.described"]({sourceEntityId:id, roomId:"square"});
    return { world, actor, commands, describe };
}

test("MAP LOCAL shows a grid once, without builder diagnostics or ASCII feedback", () => {
    const {world, actor, commands, describe} = mapFixture();
    commands.map(actor, {view:"LOCAL"});
    describe("one");
    expect(world.renderAreaMap).toHaveBeenCalledWith("square", {
        scope:"radius", radius:3, label:"dot", showCurrent:true
    });
    expect(world.sendVisual).toHaveBeenCalledTimes(1);
    expect(world.sendVisual.mock.calls[0][1]).toContain("[*]-[ ]");
    expect(world.sendVisual.mock.calls[0][1]).not.toContain("hidden-room-id");
    expect(actor.send).toHaveBeenCalledWith("Waystone Square\r\n");
});

test("automatic map is opt-in per character and shows the key only on enable", () => {
    const {world, actor, commands, describe} = mapFixture();
    describe("one");
    expect(world.renderAreaMap).not.toHaveBeenCalled();
    commands.minimap(actor, {});
    expect(world.sendVisual.mock.calls[0][1]).toContain("North is up");
    describe("two");
    describe("one");
    expect(world.sendVisual).toHaveBeenLastCalledWith("one", "[*]-[ ]\r\n");
    commands.map(actor, {view:"off"});
    describe("one");
    expect(world.sendVisual).toHaveBeenCalledTimes(2);
});

function tipsFixture(graduated = false) {
    const events = {}, props = {}, sent = [];
    let now = 0, pulse, command;
    const busy = {};
    const { beginTips } = load("commands/tips.js", {
        commands: { register: cmd => command = cmd.handler },
        events: { on: (key, callback) => events[key] = callback },
        schedule: { every: (_, fn) => pulse = fn },
        cutscene: { isActive: () => !!busy.scene },
        combat: { isInCombat: () => !!busy.fighting },
        rest: { getRestState: () => busy.sleeping ? "sleeping" : "awake" },
        world: {
            getCurrentTick: () => now, getEntityRoomId: () => "academy",
            getEntitiesInRoom: () => [{id:"one"}],
            getProperty: (_, key) => props[key],
            setProperty: (_, key, value) => { props[key] = value; },
            sendPrivate: (_, msg) => sent.push(msg)
        }
    }, { graduated: () => graduated });
    return { sent, busy, events, login: () => beginTips("one"),
        tick: t => { now = t; pulse(); },
        type: option => command({entityId:"one", send:jest.fn()}, {option}) };
}

test("first tip explains the controls, manual tips preserve opt-out across login", () => {
    const t = tipsFixture();
    t.login();
    expect(t.sent[0]).toMatch(/TIPS NEXT.*TIPS OFF.*TIPS ON/);
    t.type("off");
    t.type("next");
    expect(t.sent[1]).toContain("HELP SAY");
    t.events["player.logout"]({sourceEntityId:"one"});
    t.login();
    t.tick(6000);
    expect(t.sent).toHaveLength(2);
    t.type("on");
    t.tick(9000);
    expect(t.sent[2]).toContain("SAY HELLO");
    t.events["academy.graduated"]({data:{entityId:"one"}});
    t.tick(12000);
    expect(t.sent).toHaveLength(3);
    const veteran = tipsFixture(true);
    veteran.login();
    veteran.tick(6000);
    expect(veteran.sent).toHaveLength(0);
});

test("a busy player gets one deferred tip after the room quiets down", () => {
    const t = tipsFixture();
    t.login();
    t.busy.fighting = true;
    t.tick(3000);
    t.busy.fighting = false;
    t.busy.scene = true;
    t.tick(6000);
    t.busy.scene = false;
    t.busy.sleeping = true;
    t.tick(9000);
    t.busy.sleeping = false;
    t.events["communication.message"]({data:{channel:"say",roomId:"academy"}});
    t.tick(9250);
    expect(t.sent).toHaveLength(1);
    t.tick(9300);
    t.tick(9350);
    expect(t.sent).toHaveLength(2);
});

test("palette styles new and returning stock prompts without replacing custom prompts", () => {
    const events = {};
    const templates = {
        returning: "<hp>[HP]: {hp}/{maxhp}</hp> | <mana>[Mana]: {mana}/{maxmana}</mana> | <mv>[Mv]: {mv}/{maxmv}</mv>> ",
        custom: "{hp}> ",
        blank: ""
    };
    load("hooks/palette.js", {
        rarity: { register() {} },
        events: { on: (name, fn) => { events[name] = fn; } },
        world: {
            getProperty: id => templates[id],
            setProperty: (id, key, value) => {
                expect(key).toBe("prompt_template");
                templates[id] = value;
            }
        }
    });
    events["character.created"]({ sourceEntityId: "fresh" });
    for (const id of ["returning", "custom", "blank"]) {
        events["player.login"]({ sourceEntityId: id });
    }
    expect(templates.fresh).toContain("<subtle>[HP]:</subtle> <hp>{hp}/{maxhp}</hp>");
    expect(templates.returning).toBe(templates.fresh);
    expect(templates.custom).toBe("{hp}> ");
    expect(templates.blank).toBe("");
});

test("the opening and tips leave room at 80 columns", () => {
    const { WEAVER_OPENER_BEATS } = load("hooks/weaver-opener.js", { events: { on() {} } });
    const t = tipsFixture();
    t.login();
    for (let i = 0; i < 12; i++) { t.type("next"); }
    const theme = fs.readFileSync(path.join(__dirname, "../strings/theme.yaml"), "utf8");
    for (const text of [...WEAVER_OPENER_BEATS.map(beat => beat.text), ...t.sent]) {
        for (const [, tag] of text.matchAll(/<(tw\.\w+)>/g)) {
            expect(theme).toContain(tag + ":");
        }
        for (const line of text.replace(/<[^>]+>/g, "").split(/\r?\n/)) {
            expect(line.length).toBeLessThan(80);
        }
    }
});
