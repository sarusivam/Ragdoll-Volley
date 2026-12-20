import test from "node:test";
import assert from "node:assert/strict";
import Matter from "matter-js";
import { Game, T } from "../physics.js";
import { Clock } from "../flow.js";
import { pointDisplay, scorePalette } from "../scoreboard.js";
import { shopKits } from "../jerseys.js";
import { FirstReturn } from "../tutorial.js";
import { checkpoint, readCup, createCup, finishRound, homeKits } from "../tournament.js";
import { botController } from "../bot.js";

test("scoreboard palettes use the primary jersey color and keep text readable", () => {
  assert.deepEqual(scorePalette({ shirt: "#191a22", trim: "#f4c45c" }, 1), {
    paper: "#191a22", ink: "#ffffff", accent: "#f4c45c",
  });
  assert.equal(scorePalette({ shirt: "#effaff", trim: "#c2f4df" }, 0).accent, "#000000");
  assert.equal(scorePalette({ trim: "#304a83" }, 0).paper, "#304a83");
  assert.equal(scorePalette(undefined, 1).paper, "#a8def1");
  const luminance = color => {
    const parts = color.match(/[a-f0-9]{2}/gi).map(pair => Number.parseInt(pair, 16) / 255);
    const linear = parts.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
  };
  for (const kit of shopKits) {
    const { paper, ink } = scorePalette(kit, 0);
    assert.equal(paper, kit.shirt);
    const [dark, light] = [luminance(paper), luminance(ink)].sort((a, b) => a - b);
    assert.ok((light + .05) / (dark + .05) >= 4.5, kit.name);
  }
});
const idle = [{move:0}, {move:0}];
test("tied match targets are isolated, results persist, new matches clear totals", () => {
  for (const mode of ["quick","local","bot","tournament","quick"]) {
    for (const side of [0,1]) {
      const g = new Game(undefined, mode);
      const target = mode === "quick" ? 5 : 10;
      g.score.fill(target-1);
      g.phase = "live";
      g.stats.saves = 3;
      Matter.Body.setPosition(g.ball, {x:side ? 100 : 1100, y:401});
      g.step(idle);
      g.point();
      assert.equal(g.score[side], target);
      for (let i=0;i<1600;i++) g.step(idle);
      assert.equal(g.phase,"finished");
      assert.equal(g.stats.saves,3);
      g.reset();
      assert.deepEqual(g.stats,{hits:0,saves:0,longest:0,best:null});
      assert.deepEqual(g.score,[0,0]);
    }
  }
});

test("pause drops input, freezes every clock and resumes without catch-up", () => {
  const clock = new Clock(), g = new Game();
  g.phase = "live";
  const p = g.players[0];
  p.speedMs = p.growthMs = 2000;
  p.cool = 600;
  p.charge = 100;
  const tick = () => g.step(idle);
  clock.advance(0,tick);
  clock.advance(15,tick);
  clock.held.add("KeyD");
  clock.pressed.add("Space");
  const state = () => [g.engine.timing.timestamp,g.timer,g.ball.position.y,p.charge,p.cool,p.growthMs,p.speedMs,g.pickup.remainingMs];
  const before = state();
  clock.reset(true);
  clock.advance(30000,tick);
  assert.deepEqual(state(),before);
  clock.reset();
  clock.advance(40000,tick);
  assert.deepEqual(state(),before);
  assert.equal(clock.held.size+clock.pressed.size,0);
  clock.advance(40009,tick);
  assert.equal(g.engine.timing.timestamp,2*T.dt);
});

test("one resolved hit per overlap, true saves and perfect timing boundaries", () => {
  for (const [elapsed,type] of [[80,"perfect"],[81,"power"],[199,"power"],[200,"tap"],[null,"save"]]) {
    const sounds = [], g = new Game(s => sounds.push(s));
    const p = g.players[0];
    g.phase = "live";
    Matter.Body.setPosition(g.ball,{x:310,y:342});
    if (elapsed === null) { p.dive = 200; g.lastTouch = 1; }
    else p.charge = T.powerMs-elapsed;
    g.touch(p,p.torso);
    g.touch(p,p.limbs[0]);
    assert.equal(g.stats.hits,1);
    assert.equal(g.stats.saves,Number(type==="save"));
    assert.deepEqual(sounds,[type]);
  }
  const g = new Game();
  g.phase = "live";
  g.step([{move:0,power:true,dive:true},idle[1]]);
  assert.equal(g.hit,null);
  assert.equal(g.stats.saves,0);
});

test("only new contacts crossing toward the opponent count", () => {
  const cheers = [];
  const g = new Game((event, count) => { if (event === "rally") cheers.push(count); });
  g.crossing(590,610);
  assert.equal(g.rally,0);
  for (let i=0;i<10;i++) {
    const p = g.players[i%2];
    g.engine.timing.timestamp += 200;
    g.touch(p,p.torso);
    g.crossing(600-p.dir,600+p.dir);
    g.crossing(601,599);
    g.crossing(599,601);
    assert.equal(g.rally,i+1);
    assert.equal(cheers.length, Math.max(0, i - 2));
  }
  g.round();
  assert.equal(g.rally,0);
  assert.equal(g.stats.longest,10);
  for (let i=0;i<4;i++) {
    const p = g.players[0];
    g.engine.timing.timestamp += 200;
    g.touch(p,p.torso);
    g.crossing(599,601);
  }
  assert.deepEqual(cheers,[4,4,5,6,7,8,9,4]);
  const athlete = g.players[0];
  g.engine.timing.timestamp += 200;
  g.contact(athlete, "save");
  g.contact(athlete, "tap");
  assert.deepEqual(cheers.slice(-2), [4,4], "one cheer for a resolved save before the ball crosses again");
  g.crossing(599,610);
  assert.equal(cheers.length, 9, "subsequent crossings do not cheer twice");
  g.round();
  g.engine.timing.timestamp += 200;
  g.contact(athlete, "save");
  assert.equal(cheers.length, 9, "a new serve starts quiet");
  for (const mode of ["tutorial","demo"]) {
    const practice = new Game(event => assert.notEqual(event,"rally"),mode);
    practice.touch(practice.players[0],practice.players[0].torso);
    practice.crossing(599,601);
    assert.equal(practice.stats.hits+practice.rally,0);
  }
});

test("first feed retries and can be returned with movement alone", () => {
  const g = new Game(undefined,"tutorial"), lesson = new FirstReturn(g);
  for (let i=0;i<300 && !lesson.missed;i++) lesson.step({move:0});
  assert.ok(lesson.missed);
  for (let i=0;i<300 && lesson.state!=="done";i++) lesson.step({move:i<32?1:0});
  assert.equal(lesson.state,"done");
  assert.ok(g.ball.velocity.y<0);
});

test("versioned round boundaries survive reload and clear on elimination or championship", t => {
  const store = new Map();
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)
  }});
  t.after(()=>delete globalThis.localStorage);
  const cup = createCup(2);
  const initial = checkpoint(cup, homeKits[1]);
  assert.deepEqual(initial, { version: 1, tier: 2, wins: 0, kit: "Lagoon" });
  assert.deepEqual(readCup(homeKits), initial);
  assert.equal(createCup(readCup(homeKits).tier).opponents[0].name, "Ari");
  for (let i=1;i<=3;i++) {
    cup.status = "playing";
    finishRound(cup,true);
    finishRound(cup,true);
    assert.equal(cup.wins,i);
    checkpoint(cup,homeKits[1]);
    const saved = readCup(homeKits);
    assert.deepEqual(saved, i === 3 ? null : { version: 1, tier: 2, wins: i, kit: "Lagoon" });
    if (saved) assert.equal(createCup(saved.tier).opponents[saved.wins].name, ["Ari", "Lux", "Mika"][i]);
  }
  assert.equal(cup.status,"champion");
  const run = createCup(1);
  for (const won of [true,false]) {
    run.status = "playing";
    finishRound(run,won);
    checkpoint(run,homeKits[0]);
  }
  assert.equal(readCup(homeKits),null);
  assert.equal(run.wins,1);
  for (const data of ["{","null",'{"version":1,"tier":0,"wins":3,"kit":"Sunset"}']) {
    store.set("volley-cup",data);
    assert.equal(readCup(homeKits),null);
  }
  delete globalThis.localStorage;
  assert.equal(readCup(homeKits),null);
  assert.doesNotThrow(()=>checkpoint(run,homeKits[0]));
  assert.deepEqual(checkpoint(createCup(0), homeKits[0]), { version: 1, tier: 0, wins: 0, kit: "Sunset" });
});

test("refresh rates produce identical fixed-step flights and cooldowns", () => {
  const run = hz => {
    const g = new Game(), clock = new Clock();
    g.phase = "live";
    g.pickup = null;
    g.pickupTimer = 6000;
    for (let i=0;i<=hz*2;i++) clock.advance(i*1000/hz,()=>g.step([
      {move:0,power:g.engine.timing.timestamp>1600},idle[1]
    ]));
    return [g.engine.timing.timestamp,g.ball.position,g.players[0].cool,g.stats,g.hit];
  };
  const expected = run(60);
  for (const hz of [120,144,165]) assert.deepEqual(run(hz),expected);
});

test("Easy responds legally to both sides, stalls, lobs, corners and low drives", () => {
  for (const side of [0,1]) for (const [x,y,vx,vy] of [[30,64,3,0],[580,220,2,0],[305,-200,3,2],[460,246,-16,4]]) {
    const g = new Game(), bot = botController(side,"easy");
    g.phase = "live";
    g.players[side].speedMs = 900;
    Matter.Body.setPosition(g.ball,{x:side?1200-x:x,y});
    Matter.Body.setVelocity(g.ball,{x:side?-vx:vx,y:vy});
    for (let n=0;n<250;n++) {
      const input = bot(g);
      assert.ok([-1,0,1].includes(input.move));
      g.step(side ? [idle[0],input] : [input,idle[1]]);
      assert.ok(Number.isFinite(g.players[side].torso.position.x));
    }
  }
});

test("legacy profiles retain independent colors, names and previously claimed kits", async t => {
  const records = {
    "volley-wardrobe": ["Tiger Club","Voltage"],
    "volley-duo": [
      {name:"Left",kit:"Tiger Club",skin:"#724a38",hair:"#123456"},
      {name:"Right",kit:"Voltage",skin:"#bf805a",hair:"#abcdef"}
    ]
  };
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    getItem:key=>JSON.stringify(records[key]),
    setItem:()=>assert.fail("initialization must not write")
  }});
  t.after(()=>delete globalThis.localStorage);
  const {duo,roster} = await import("../locker.js");
  assert.deepEqual(duo.map(p=>({...p,kit:p.kit.name})),records["volley-duo"]);
  assert.equal(roster().length,5);
});

test("many rallies and restarts leave a single court with two joined athletes", () => {
  const g = new Game();
  for (let i=0;i<100;i++) {
    g.reset();
    assert.equal(Matter.Composite.allBodies(g.engine.world).length,17);
    assert.equal(Matter.Composite.allConstraints(g.engine.world).length,10);
  }
});

test("a low scoop, recovery, ordinary set and timed shot produce one point", () => {
  const g = new Game();
  g.phase = "live";
  g.pickup = null;
  g.pickupTimer = 30000;
  g.lastTouch = 1;
  Matter.Body.setPosition(g.ball,{x:530,y:348});
  Matter.Body.setVelocity(g.ball,{x:-20,y:1});
  const hits = [];
  for (let i=0;i<1150 && g.phase==="live";i++) {
    const dx = g.ball.position.x-g.players[0].torso.position.x-24;
    g.step([{
      move:i===0 ? 1 : Math.abs(dx)>9 ? Math.sign(dx) : 0,
      dive:i===0,
      power:g.stats.hits===2 && g.ball.velocity.y>0 && g.ball.position.y>263,
    },idle[1]]);
    if (g.hit && g.hit!==hits.at(-1)) hits.push(g.hit);
  }
  assert.deepEqual(hits.slice(0,3).map(h=>[h.type,h.side]),[["save",0],["tap",0],["perfect",0]]);
  assert.ok(g.stats.best.gap<=44);
  assert.equal(g.stats.saves,1);
  assert.deepEqual(g.score,[1,0]);
});

test("rapid repeated completion cannot award another game or cup", () => {
  const cup = createCup(0);
  cup.wins = 2;
  cup.status = "playing";
  const g = new Game(undefined,"tournament");
  g.phase = "live";
  g.score[0] = 9;
  Matter.Body.setPosition(g.ball,{x:920,y:401});
  for (let i=0;i<8;i++) {
    g.point();
    finishRound(cup,g.server===0);
  }
  assert.deepEqual(g.score,[10,0]);
  assert.equal(cup.wins,3);
  assert.equal(cup.status,"champion");
});

test("a floor collision records one grounded impact for either scoring side", () => {
  for (const x of [155, 1045]) {
    const events = [];
    const g = new Game(event => events.push(event));
    g.phase = "live";
    Matter.Body.setPosition(g.ball, { x, y: T.floor - g.ball.circleRadius });
    Matter.Body.setVelocity(g.ball, { x: 0, y: 6 });
    g.step(idle);
    assert.equal(g.phase, "point");
    const landing = g.landing;
    assert.equal(landing.x, x);
    assert.equal(landing.y, T.floor);
    assert.equal(g.score[x < 600 ? 1 : 0], 1);
    g.point();
    assert.equal(g.landing, landing);
    assert.equal(events.filter(event => event === "point").length, 1);
    while (g.phase === "point") g.step(idle);
    assert.equal(g.phase, "serve");
    assert.equal(g.landing, null);
  }
});

test("the scoreboard retracts within the existing point break", () => {
  assert.equal(pointDisplay(-1,false).reveal,0);
  assert.equal(pointDisplay(50,false).strike,true);
  assert.equal(pointDisplay(400,false).reveal,1);
  assert.equal(pointDisplay(400,false).strike,false);
  assert.ok(pointDisplay(T.pointDelayMs-190,false).reveal<1);
  assert.equal(pointDisplay(T.pointDelayMs-60,false).reveal,0);
  assert.deepEqual(pointDisplay(T.pointDelayMs,false),{reveal:0,strike:false,accent:false});
  assert.deepEqual(pointDisplay(50,true),{reveal:1,strike:false,accent:true});
  assert.equal(pointDisplay(1120,true).reveal,0);
});

test("contacts report their surface point and outgoing velocity on both sides", () => {
  for (const side of [0,1]) for (const type of ["tap","save","power"]) {
    const g = new Game();
    const player = g.players[side];
    const torso = player.torso;
    const x = torso.position.x + player.dir*17;
    const y = torso.position.y - 16;
    Matter.Body.setPosition(g.ball, { x, y });
    Matter.Body.setVelocity(g.ball, { x: player.dir, y: 3 });
    if (type === "save") { player.dive = T.diveMs; g.lastTouch = 1 - side; }
    if (type === "power") player.charge = T.powerMs-100;
    g.touch(player, torso);
    const hit = g.hit;
    assert.equal(hit.type, type);
    assert.equal(hit.side, side);
    assert.equal(hit.x, x);
    assert.equal(hit.y, y);
    assert.ok(Math.abs(Math.hypot(hit.impactX-x,hit.impactY-y)-g.ball.circleRadius)<1e-8);
    assert.ok(Math.hypot(hit.vx-g.ball.velocity.x,hit.vy-g.ball.velocity.y)<1e-8);
    assert.equal(Math.sign(hit.vx),player.dir);
    assert.ok(hit.vy<0);
    g.touch(player, player.limbs[0]);
    assert.equal(g.hit, hit);
  }
});
