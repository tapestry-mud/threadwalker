const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const yaml = require("js-yaml");

function script(file, imports, bindings) {
    const source = fs.readFileSync(path.join(__dirname, "../scripts", file + ".js"), "utf8");
    return vm.runInNewContext(source.replace(/^import .*;$/gm, "").replace(/^export /gm, "") +
        "\n({" + bindings + "})", { ...imports });
}
const { chapters } = script("hunts/chapters", {}, "chapters");
const HALL = "tapestry-mud-threadwalker:hub-tapestry-hall";
const routeFor = tapestry => script("hunts/route", { tapestry, chapters, HALL, graduated: () => true },
    "address,chapterHere,command,nextChapter,nextHunt,enterHunt,journal,ending");
const { address } = routeFor({});
const opposite = {north:"south", south:"north", east:"west", west:"east", up:"down", down:"up"};

function content(ch, kind) {
    const dir = path.join(__dirname, "../areas/tw-" + ch.key, kind);
    return new Map(fs.readdirSync(dir).filter(name => name.endsWith(".yaml")).map(name => {
        const doc = yaml.safeLoad(fs.readFileSync(path.join(dir, name), "utf8"));
        expect(doc.id).toBe("tapestry-mud-threadwalker:" + path.basename(name, ".yaml"));
        return [doc.id, doc];
    }));
}

test.each(chapters)("$key trails are connected and the advertised prizes exist", ch => {
    const rooms = content(ch, "rooms");
    const items = content(ch, "items");
    const mobs = content(ch, "mobs");
    expect(new Set([...rooms.keys(), ...items.keys(), ...mobs.keys()]).size).toBe(rooms.size + items.size + mobs.size);
    const reached = new Set([address(ch, "entry")]);
    for (const id of reached) {
        const room = rooms.get(id);
        expect(room.area).toBe("tw-" + ch.key);
        for (const [direction, target] of Object.entries(room.exits)) {
            expect(rooms.get(target).exits[opposite[direction]]).toBe(id);
            reached.add(target);
        }
        for (const spawn of room.spawns || []) { expect(mobs.has(spawn.mob)).toBe(true); }
    }
    expect(reached.size).toBe(rooms.size);
    expect(reached.has(address(ch, "relay"))).toBe(true);
    const boss = mobs.get(address(ch, ch.target.toLowerCase()));
    if (ch.start > chapters[0].start) { expect(boss.properties.swell_tell).toBe("shape"); }
    expect(rooms.get(address(ch, "lair")).spawns[0].mob).toBe(boss.id);
    expect(boss.tags).toContain("manual_loot");
    expect(boss.properties.swell_line1_counter).toBe(ch.technique);
    expect(boss.properties.swell_line2_counter).toBe("brace");
    expect(boss.equipment).toContain(address(ch, ch.prize));
    expect(mobs.get(address(ch, ch.side)).equipment).toContain(address(ch, ch.kit));
    for (const keyword of [ch.prize, ch.kit, ch.relic]) {
        expect(items.get(address(ch, keyword)).keywords).toContain(keyword);
    }
    const relic = items.get(address(ch, ch.relic));
    expect(relic.name).toBe(ch.artifact);
    expect(relic.keywords).toContain(ch.relicKeyword);
    expect(relic.properties).toMatchObject({ rarity:"artifact", slot:ch.slot });
    expect(items.get(address(ch, ch.prize)).properties.slot).not.toBe(ch.slot);
});

function setup() {
    const events = {}, commands = {}, props = {}, mobs = {};
    const ch = chapters[0];
    const roomId = address(ch, "lair");
    const cord = address(ch, "relay");
    const party = ["leader", "second", "ally", "visitor"];
    const loc = { support:cord };
    const tapestry = {
        events:{ on:(key, cb) => { events[key] = cb; } },
        commands:{ register:def => { commands[def.name] = def.handler; } },
        mobs:{ registerScript:(id, hooks) => { mobs[id.split(":").pop()] = hooks; } },
        progression:{ grant:jest.fn() },
        returnaddress:{ set:jest.fn() },
        quests:{ isCompleted:() => true },
        combat:{ getCombatants:()=>["second"], tryExtendWindow:jest.fn(), isInCombat:()=>false },
        items:{ spawnToInventory:jest.fn(() => ({id:"reward"})) },
        equipment:{ equip:jest.fn() },
        world:{
            getProperty:(id,key) => props[id + key],
            setProperty:(id,key,v) => { props[id + key] = v; },
            getEntityRoomId:id => loc[id],
            getEntity:id => ({name:id}),
            getEntitiesInRoom:(room,kind) => kind === "player" ? party.map(id=>({id})) : [],
            getRoomName:() => "Entry", teleportEntity:jest.fn(() => true),
            send:jest.fn(), sendToRoom:jest.fn(), sendToRoomExcept:jest.fn(),
            sendToArea:jest.fn(), sendRoomDescription:jest.fn()
        }
    };
    const route = routeFor(tapestry);
    const roll = jest.fn();
    script("hunts/encounters", { ...route, chapters, HALL, tapestry, Math:{random:roll} }, "");
    script("mobs/tram", { ...route, tapestry }, "");
    const kill = () => events["mob.killed"]({roomId, sourceEntityId:"leader", targetEntityId:"boss",
        data:{templateId:address(ch,"harl")}});
    const pull = () => {
        events["combat.swell.telegraph"]({roomId, sourceEntityId:"boss", data:{targetId:"leader", firstBeat:true}});
        commands.tug({entityId:"support", roomId:cord, name:"M", send:jest.fn()});
    };
    return { props, route, tapestry, events, roll, loc, kill, pull, roomId, mobs };
}

test("joining an existing hunt needs no chapter key and gives each visitor a return address", () => {
    const { route, tapestry } = setup();
    for (const entityId of ["a","b"]) {
        route.enterHunt({roomId:HALL, entityId, send:jest.fn()}, "hush");
        expect(tapestry.world.teleportEntity).toHaveBeenCalledWith(entityId, address(chapters[5],"entry"));
        expect(tapestry.returnaddress.set).toHaveBeenCalledWith(entityId, HALL);
    }
});

test("kill credit includes fighters, their present group and a successful helper, once each", () => {
    const {props, tapestry, kill, pull, route} = setup();
    props.allygroup_id = props.leadergroup_id = "friends";
    tapestry.combat.tryExtendWindow.mockReturnValue(true);
    pull(); kill(); kill();
    expect(tapestry.progression.grant.mock.calls.map(args => args[0]).sort()).toEqual(["ally","leader","second","support"]);
    expect(route.nextChapter("leader").key).toBe("tide");
    expect(route.nextChapter("visitor").key).toBe("forge");
});

test.each([[false, true], [true, false]])("support requires an accepted pull and presence at the cord", (accepted, present) => {
    const {tapestry, loc, kill, pull, route} = setup();
    tapestry.combat.tryExtendWindow.mockReturnValue(accepted);
    pull();
    if (!present) { loc.support = HALL; }
    kill();
    expect(route.journal("support")).toEqual([]);
});

test("artifact and manual are independent rolls on spawn, and only the artifact is worn", () => {
    const {tapestry, roll, props, roomId, events} = setup();
    props.bosstemplate_id = address(chapters[0],"harl");
    roll.mockReturnValueOnce(0.01).mockReturnValueOnce(0.29);
    events["mob.spawn"]({sourceEntityId:"boss",roomId});
    expect(tapestry.equipment.equip).not.toHaveBeenCalled();
    expect(tapestry.items.spawnToInventory).toHaveBeenCalledWith("tapestry-mud-threadwalker:bash-folio","boss");
    roll.mockReturnValueOnce(0.009).mockReturnValueOnce(0.30);
    events["mob.spawn"]({sourceEntityId:"boss",roomId});
    expect(tapestry.equipment.equip).toHaveBeenCalledWith("boss","reward","hands");
    expect(tapestry.items.spawnToInventory).toHaveBeenCalledTimes(2);
});

test("Nell checks every chapter, retries failed delivery and issues exactly one key", () => {
    const { mobs, tapestry, props } = setup();
    const ask = () => mobs.nell.onSay({}, {entityId:"one"}, "last car");
    props.oneselvedge_chapters = "forge,forge,tide,bloom,watch,hush";
    ask();
    expect(tapestry.items.spawnToInventory).not.toHaveBeenCalled();
    props.oneselvedge_chapters += ",ink";
    tapestry.items.spawnToInventory.mockReturnValueOnce(null);
    ask(); ask(); ask();
    expect(tapestry.items.spawnToInventory).toHaveBeenCalledTimes(2);
    expect(props.oneplatform_key_claimed).toBe(true);
});

test("the Echo rotates its signals after resolution and keeps all three answers distinct", () => {
    let resolve;
    const props = {template_id:"tapestry-mud-threadwalker:hush-echo", swell_line1_id:"strike"};
    script("hunts/mirror", { ...routeFor({}), tapestry:{
        commands:{register(){}},
        events:{on:(key, fn) => {expect(key).toBe("combat.swell.resolve"); resolve = fn;}},
        world:{getProperty:(_,key) => props[key], setProperty:(_,key,value) => {props[key] = value;}}
    }}, "");
    for (const [answer, clue] of [["brace",/fist/], ["sever",/tether/], ["sidestep",/fingers/]]) {
        resolve({sourceEntityId:"echo",roomId:"tapestry-mud-threadwalker:hush-lair"});
        expect(props.swell_line1_counter).toBe(answer);
        expect(props.swell_line1_tell_shape).toMatch(clue);
        expect(props.swell_line2_counter).not.toBe(answer);
    }
});

test("a graduate's tear follows the first missing memory even after helping out of order", () => {
    const { route, tapestry, props } = setup();
    const { enterHubPortal } = script("portal", {
        HALL, tapestry, ...route, graduated: () => true
    }, "enterHubPortal");
    props.oneselvedge_chapters = "forge,bloom,watch";
    enterHubPortal({entityId:"one",roomId:HALL,send:jest.fn()});
    expect(tapestry.world.teleportEntity).toHaveBeenCalledWith("one",address(chapters[1],"entry"));
});

test.each(chapters)("$key rewards a circuit and keeps the boss below a level", ch => {
    const threshold = level => Math.floor(100 * Math.pow(level, 1.3));
    const step = threshold(ch.start + 1) - threshold(ch.start);
    const mobs = content(ch, "mobs");
    const boss = mobs.get(address(ch, ch.target.toLowerCase()));
    expect(boss.properties.xp_value + ch.xp).toBeLessThan(step);
    const circuit = Array.from(mobs.values()).reduce((sum, m) => sum + m.properties.xp_value, ch.xp);
    expect(circuit).toBeGreaterThan(step);
    expect(circuit).toBeLessThan(threshold(ch.end) - threshold(ch.start));
    const room = content(ch, "rooms").get(address(ch, "arsenal"));
    const holder = mobs.get(room.spawns[0].mob);
    const weapon = content(ch, "items").get(holder.equipment[0]);
    expect(holder.name).toBe(ch.hunter);
    expect(holder.properties.swell_tell).toBe("shape");
    expect(weapon.name.toLowerCase()).toBe(ch.weapon.toLowerCase());
    expect(weapon.properties.slot).toBe("wield");
    for (const m of mobs.values()) {
        if (m.properties.swell_window) { expect(m.properties.swell_early_whiff).toBeTruthy(); }
        if (m.base_disposition === "hostile") { expect(m.tags).toContain("active_xp"); }
    }
});
