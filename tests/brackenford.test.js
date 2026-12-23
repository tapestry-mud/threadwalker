const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const yaml = require("js-yaml");
const base = path.join(__dirname, "../brackenford");
const read = name => fs.readFileSync(path.join(base,name), "utf8");
const doc = name => yaml.safeLoad(read(name));

test("Greyback teaches both counters at the opening", () => {
    const p = doc("areas/greenwood/mobs/greyback.yaml").properties;
    expect(p.swell_tell).toBe("full");
    for (const line of ["swell_line1", "swell_line2"]) {
        const cue = p[line + "_tell_full"];
        expect(cue).toContain("An opening!");
        expect(cue).toContain("<tw.command>" + p[line + "_counter"].toUpperCase() + "</tw.command>");
    }
});

function village(level=5,done=true) {
    let job = "villager";
    const skill = {};
    const classes = {};
    const flags = {};
    const recordMilestone = jest.fn();
    const active = new Set();
    const offer = jest.fn((_,key)=>active.add(key));
    const tapestry = {
        races:{register(){}},commands:{register(){}},
        classes:{register:def=>{classes[def.id]=def;},setClass:(_,key)=>{job=key;}},
        world:{getProperty:(_,key)=>key==="class"?job:flags[key],getEntityRoomId:()=>flags.room,send:jest.fn()},
        progression:{getLevel:()=>level},quests:{offer,recordMilestone,isActive:(_,key)=>active.has(key),
            isCompleted:(_,key)=>key.endsWith(":first-dance")?!!flags.arrived:done},
        abilities:{getProficiency:(_,key)=>skill[key],setProficiency:(_,key,value)=>{skill[key]=value;}}
    };
    const run = read("scripts/classes.js").replace(/^import .*;$/gm,"").replace(/^export /gm,"");
    return {...vm.runInNewContext(run + "\n({trades,accept,prefix,reviewLesson,syncFestival,festivalHint})",{tapestry}),skill,job:()=>job,classes,send:tapestry.world.send,flags,offer,recordMilestone};
}

test("Garrick can replay the lesson without granting the apprenticeship twice",()=>{
    const v = village();
    const fighter = v.trades.find(t=>t.key==="fighter");
    expect(v.reviewLesson("p",fighter)).toBe(false);
    v.accept("p",v.prefix+"smithy","fighter");
    const first = v.send.mock.calls[0][1];
    expect(first).toContain("Parry works automatically");
    expect(first).toContain("You are a Fighter.");
    expect(first).toContain("<tw.command>BASH WOLF</tw.command>");
    v.skill.bash = 91;
    expect(v.reviewLesson("p",fighter)).toBe(true);
    const replay = v.send.mock.calls.at(-1)[1];
    expect(replay).toContain("BASH WOLF");
    expect(replay).not.toContain("You are a Fighter.");
    expect(v.skill.bash).toBe(91);
});

test.each([true,false])("the main quest tracks either order, ribbon first = %s",early=>{
    const v = village();
    const quest = doc("quests/first-dance.yaml");
    expect(quest.type).toBe("main");
    const credits = ()=>new Set(v.recordMilestone.mock.calls.map(call=>call[2]));
    v.syncFestival("p",true);
    expect(credits().size).toBe(0);
    if (early) {
        v.flags.village_ribbon = true;
        v.syncFestival("p");
        expect([...credits()]).toEqual(["archery"]);
    }
    v.accept("p",v.prefix+"smithy","fighter");
    if (!early) {
        expect([...credits()]).toEqual(["trade"]);
        expect(v.festivalHint("p")).toContain("SHOOT");
        v.flags.village_ribbon = true;
        v.syncFestival("p");
    }
    expect(credits()).toEqual(new Set(quest.stages[0].objectives.map(o=>o.id)));
    expect(v.festivalHint("p")).toContain("REEL");
    v.flags.village_dance = true;
    v.syncFestival("p");
    expect(credits()).toContain(quest.stages[1].objectives[0].id);
    expect(v.festivalHint("p")).toBe("");
    expect(v.offer).toHaveBeenCalledTimes(1);
});

test("a returning archery winner keeps credit without an inventory check",()=>{
    const v = village();
    v.flags.village_ribbon = true;
    v.syncFestival("p");
    expect(v.recordMilestone).toHaveBeenCalledWith("p",v.prefix+"first-dance","archery");
    expect(v.festivalHint("p")).not.toContain("SHOOT");
});

test.each(["fighter","hunter","scholar"])("%s needs the right completed errand, teacher and level", key=>{
    for (const [level,done] of [[4,true],[5,false],[5,true]]) {
        const v = village(level,done);
        const t = v.trades.find(row=>row.key===key);
        v.accept("p",v.prefix+"barn",key);
        expect(v.job()).toBe("villager");
        v.accept("p",v.prefix+t.room,key);
        if (level<5 || !done) {
            expect(v.job()).toBe("villager");
            expect(v.skill).toEqual({});
        } else {
            expect(v.job()).toBe(key);
            for (const entry of v.classes[key].path) expect(v.skill[entry.ability_id]).toBeGreaterThan(1);
            for (const other of v.trades) v.accept("p",v.prefix+other.room,other.key);
            expect(v.job()).toBe(key);
            expect(Object.keys(v.skill)).toHaveLength(2);
        }
    }
});

test("the spawn reaches every job and both ends of every delivery",()=>{
    const entities = new Map(), rooms = new Map();
    for (const area of ["brackenford","greenwood"]) {
        for (const kind of ["rooms","items","mobs"]) {
            const dir = "areas/"+area+"/"+kind;
            if (!fs.existsSync(path.join(base,dir))) continue;
            for (const file of fs.readdirSync(path.join(base,dir))) {
                const entity = doc(dir+"/"+file);
                expect(entities.has(entity.id)).toBe(false);
                entities.set(entity.id,entity);
                if (kind==="rooms") rooms.set(entity.id,entity);
            }
        }
    }
    const seen = new Set([doc("server.yaml").game.spawn_room]);
    const people = new Set();
    const inverse = {north:"south",south:"north",west:"east",east:"west"};
    for (const roomId of seen) {
        const room = rooms.get(roomId);
        for (const [dir,target] of Object.entries(room.exits)) {
            expect(rooms.get(target).exits[inverse[dir]]).toBe(roomId);
            seen.add(target);
        }
        for (const {mob} of room.spawns || []) {
            expect(entities.get(mob).type).toBe("npc");
            people.add(mob);
        }
    }
    expect(seen.size).toBe(rooms.size);
    for (const file of fs.readdirSync(path.join(base,"quests"))) {
        const q = doc("quests/"+file);
        if (q.giver) expect(people.has(q.giver)).toBe(true);
        for (const goal of q.stages.flatMap(s=>s.objectives)) {
            if (goal.type==="milestone") {
                expect(goal.description).toBeTruthy();
                continue;
            }
            expect(people.has(q.giver)).toBe(true);
            expect(people.has(goal.npc)).toBe(true);
            expect(entities.get(goal.target).type).toBe("item");
        }
        for (const item of q.rewards.items || []) expect(entities.has(item)).toBe(true);
    }
});
