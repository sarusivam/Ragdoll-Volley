import test from "node:test";
import assert from "node:assert/strict";
import Matter from "matter-js";
import { Game, T } from "../physics.js";
const { Body } = Matter;
const idle = () => [{ move: 0 }, { move: 0 }];
function live() {
  const g = new Game();
  g.reset();
  g.phase = "live";
  return g;
}
test("a missed power input leaves the entire flight unchanged", () => {
  const a = live(),
    b = live();
  for (let i = 0; i < 40; i++) {
    a.step([{ move: 0, power: i === 0 }, { move: 0 }]);
    b.step(idle());
    assert.deepEqual(a.ball.position, b.ball.position);
  }
  assert.equal(a.players[0].charge, 0);
});
test("normal body contact returns a descending serve", () => {
  const g = live();
  for (let i = 0; i < 400; i++) {
    g.step(idle());
    if (g.ball.velocity.y < -4 && g.ball.position.y > 230) return;
  }
  assert.fail("no return");
});
test("long rallies gradually speed up only the horizontal component of normal returns", () => {
  const g = live();
  const hit = (player, { dive = 0, charge = 0 } = {}) => {
    player.dive = dive;
    player.charge = charge;
    g.boostedThisStep = false;
    g.engine.timing.timestamp += 100;
    Body.setPosition(g.ball, {
      x: player.torso.position.x + player.dir * 9,
      y: player.torso.position.y - 22,
    });
    Body.setVelocity(g.ball, { x: player.dir * 5, y: 4 });
    g.touch(player, player.torso);
    return { ...g.ball.velocity };
  };
  const ordinary = hit(g.players[0]);
  const save = hit(g.players[0], { dive: T.diveMs });
  const power = hit(g.players[0], { charge: T.powerMs });

  for (let returns = 0; returns <= 14; returns++) {
    const player = g.players[returns % 2];
    const outgoing = hit(player);
    const gain = returns < 6 ? 1 : returns < 8 ? 1.02 : returns < 10 ? 1.04 : 1.06;
    assert.ok(Math.abs(outgoing.x - player.dir * ordinary.x * gain) < 1e-9);
    assert.equal(outgoing.y, ordinary.y);
    g.crossing(600 - player.dir, 600 + player.dir);
    assert.equal(g.rally, returns + 1);
  }

  assert.deepEqual(hit(g.players[0], { dive: T.diveMs }), save);
  assert.deepEqual(hit(g.players[0], { charge: T.powerMs }), power);
  g.round();
  assert.equal(g.rally, 0);
  assert.deepEqual(hit(g.players[0]), ordinary);
});
test("one charged contact across overlapping bodies", () => {
  const g = live(),
    p = g.players[0],
    b = g.ball;
  Body.setPosition(b, {
    x: p.torso.position.x + 9,
    y: p.torso.position.y - 22,
  });
  const before = g.touch.bind(g);
  let boosts = 0;
  g.touch = (player, part) => {
    if (player.charge) boosts++;
    before(player, part);
  };
  g.step([{ move: 0, power: true }, { move: 0 }]);
  assert.equal(boosts, 1);
  assert.equal(p.charge, 0);
  assert.ok(p.cool > 0);
});
test("maximum speed shots rebound from walls and net", () => {
  for (const [x, y, v] of [
    [25, 130, -1],
    [1175, 130, 1],
    [570, 310, 1],
    [630, 310, -1],
  ]) {
    const g = live();
    Body.setPosition(g.ball, { x, y });
    Body.setVelocity(g.ball, { x: v * T.speedCap, y: 0 });
    for (let i = 0; i < 5; i++) g.step(idle());
    assert.ok(g.ball.velocity.x * v < 0);
    assert.ok(g.ball.position.x >= 20 && g.ball.position.x <= 1180);
  }
});
test("sand contact scores once, ten wins and rematch rebuilds both athletes", () => {
  const g = live();
  for (let n = 1; n <= 10; n++) {
    g.phase = "live";
    Body.setPosition(g.ball, { x: 140, y: T.floor - 22 });
    Body.setVelocity(g.ball, { x: 0, y: 4 });
    g.step(idle());
    for (let i = 0; i < 80; i++) g.step(idle());
    assert.deepEqual(g.score, [0, n]);
    if (n < 10) {
      assert.equal(g.phase, "point");
      while (g.phase === "point") g.step(idle());
    }
  }
  assert.equal(g.phase, "won");
  const old = g.players;
  while (g.phase === "won") g.step(idle());
  for (let i = 0; i < 1200; i++) g.step(idle());
  assert.equal(g.phase, "finished");
  assert.deepEqual(g.score, [0, 10]);
  g.reset();
  assert.deepEqual(g.score, [0, 0]);
  g.players.forEach((p, i) => {
    assert.notEqual(p.torso, old[i].torso);
    assert.equal(p.cool, 0);
    assert.equal(p.charge, 0);
  });
  assert.equal(g.phase, "serve");
});

test("a lob rises past the old ceiling and falls back under gravity", () => {
  const g = live();
  Body.setPosition(g.ball, { x: 220, y: 25 });
  Body.setVelocity(g.ball, { x: 0, y: -16 });
  let highest = 25;
  for (let i = 0; i < 450; i++) {
    g.step(idle());
    highest = Math.min(highest, g.ball.position.y);
    if (highest < -100 && g.ball.position.y > 25) return;
  }
  assert.fail("lob did not complete its open-sky arc");
});

test("either side tumbles intact and returns joined for the serve", () => {
  for (const side of [0, 1]) {
    const g = live();
    Body.setPosition(g.ball, { x: side ? 1060 : 140, y: T.floor - 21 });
    g.step(idle());
    const loser = g.players[side];
    assert.equal(loser.parts.length, 6);
    assert.deepEqual(Matter.Composite.allConstraints(g.engine.world), g.players.flatMap(p => p.joints));
    for (let i = 0; i < 30; i++) g.step(idle());
    const head = loser.limbs[0], peakSample = head.position.y;
    assert.ok(Math.abs(loser.limbs[1].position.x - loser.limbs[2].position.x) < 100);
    for (let i = 0; i < 110; i++) g.step(idle());
    assert.ok(head.position.y > peakSample + 30);
    while (g.phase === "point") g.step(idle());
    assert.equal(Matter.Composite.allConstraints(g.engine.world).length, 10);
    assert.equal(g.score[1 - side], 1);
  }
});

test("only the last hitter earns growth and the physics bodies return to normal size", () => {
  const g = live(), p = g.players[1], head = p.limbs[0], radius = head.circleRadius;
  // Use an open patch of sky so the fixture cannot touch an athlete or the net.
  Object.assign(g.pickup, { x: 210, y: 160 });
  Body.setPosition(g.ball, { x: g.pickup.x, y: g.pickup.y });
  g.step(idle());
  assert.ok(g.pickup);
  g.touch(g.players[0], g.players[0].torso);
  g.touch(p, p.torso);
  g.step(idle());
  assert.equal(g.pickup, null);
  assert.equal(head.circleRadius, radius * 1.2);
  assert.equal(g.players[0].size, 1);
  assert.equal(p.growthMs, 6000);
  p.growthMs = T.dt;
  g.step(idle());
  assert.equal(head.circleRadius, radius);
});

test("jump pickup grants exactly one airborne jump and speed pickup accelerates its owner", () => {
  const g = live(), p = g.players[0];
  g.spawnPickup();
  assert.equal(g.pickup.type, "jump");
  g.touch(p, p.torso);
  // Use an open patch of sky so the fixture cannot touch an athlete or the net.
  Object.assign(g.pickup, { x: 210, y: 160 });
  Body.setPosition(g.ball, { x: g.pickup.x, y: g.pickup.y });
  g.step(idle());
  assert.equal(p.airJump, true);
  for (const b of p.parts) Body.translate(b, { x: 0, y: -90 });
  p.ground = 0;
  g.step([{move: 0, jump: true}, {move: 0}]);
  assert.equal(p.airJump, false);
  assert.ok(p.torso.velocity.y < -10);
  g.spawnPickup();
  assert.equal(g.pickup.type, "speed");
  // Use an open patch of sky so the fixture cannot touch an athlete or the net.
  Object.assign(g.pickup, { x: 210, y: 160 });
  Body.setPosition(g.ball, { x: g.pickup.x, y: g.pickup.y });
  g.step(idle());
  assert.equal(p.speedMs, T.effectMs);
  const steady = live(), fast = live();
  fast.players[0].speedMs = T.effectMs;
  for (let i = 0; i < 30; i++) {
    const input = [{move: 1}, {move: 0}];
    steady.step(input);
    fast.step(input);
  }
  assert.ok(fast.players[0].torso.velocity.x > steady.players[0].torso.velocity.x * 1.3);
  g.round();
  assert.equal(g.lastTouch, null);
  assert.equal(g.players[0].speedMs, 0);
});

test("uncollected pickups expire and respawn after the delay without granting an effect", () => {
  const g = live();
  const first = g.pickup;
  for (let i = 0; i <= Math.ceil(T.pickupLifetimeMs / T.dt); i++) g.updatePickup();
  assert.equal(g.pickup, null);
  assert.equal(g.pickupBurst, null);
  for (let i = 0; i < Math.ceil(T.pickupDelayMs / T.dt) + 1; i++) g.updatePickup();
  assert.ok(g.pickup);
  assert.notEqual(g.pickup.type, first.type);
});

test("an overlapping head and torso contact plays one ball tap", () => {
  const sounds = [];
  const g = new Game(event => sounds.push(event));
  g.phase = "live";
  const torso = g.players[0].torso;
  Body.setPosition(g.ball, { x: torso.position.x + 8, y: torso.position.y - 21 });
  g.step(idle());
  assert.deepEqual(sounds, ["tap"]);
});

test("home-screen rallies skip pickups while playable modes spawn them", () => {
  const demo = new Game(undefined, "demo");
  for (let i = 0; i < 1500; i++) {
    demo.step(idle());
    assert.equal(demo.pickup, null);
  }
  for (const mode of ["local", "bot", "training"]) {
    assert.ok(new Game(undefined, mode).pickup);
  }
});

test("Endless Rally returns far-side floor hits over the net and ends on a home-side miss", () => {
  for (const x of [628, 870, 1170]) {
    const g = new Game(undefined, "endless");
    g.phase = "live";
    Body.setPosition(g.ball, { x, y: T.floor - 22 });
    Body.setVelocity(g.ball, { x: 2, y: 6 });
    for (let i = 0; i < 320 && g.ball.position.x >= 600; i++) g.step(idle());
    assert.equal(g.phase, "live");
    assert.ok(g.ball.position.x < 600 && g.ball.position.y < T.netTop - 20);
    Body.setPosition(g.ball, { x: 100, y: T.floor - 22 });
    Body.setVelocity(g.ball, { x: 0, y: 6 });
    g.step(idle());
    assert.equal(g.phase, "won");
    assert.deepEqual(g.score, [0, 0]);
  }
});

test("Endless Rally counts only fresh player contacts that cross and resets on a new run", () => {
  const game = new Game(undefined, "endless");
  const idlePlayer = [{ move: 0 }];
  assert.equal(game.players.length, 1);
  assert.equal(game.competitive, false);
  game.phase = "live";
  game.crossing(595, 605);
  assert.equal(game.rally, 0);

  for (let i = 1; i <= 12; i++) {
    game.engine.timing.timestamp += 100;
    game.contact(game.players[0], "tap", { x: 8, y: -9 });
    game.contact(game.players[0], "tap", { x: 8, y: -9 });
    game.crossing(595, 605);
    game.crossing(605, 595);
    game.crossing(595, 605);
    assert.equal(game.rally, i);
  }
  assert.deepEqual(game.score, [0, 0]);
  game.point();
  assert.equal(game.phase, "won");
  for (let i = 0; i < 60; i++) game.step(idlePlayer);
  assert.equal(game.phase, "finished");
  assert.equal(game.rally, 12);
  game.reset();
  assert.equal(game.phase, "serve");
  assert.equal(game.rally, 0);
  assert.equal(game.hit, null);
  assert.equal(game.players[0].charge, 0);
});

test("a near-net rebound cannot score and a first-ball miss ends the Endless run", () => {
    const mode = "endless";
    const game = new Game(undefined, mode);
    game.phase = "live";
    Body.setPosition(game.ball, { x: 570, y: T.netTop + 22 });
    Body.setVelocity(game.ball, { x: 14, y: 0 });
    game.contact(game.players[0], "tap");
    for (let i = 0; i < 14; i++) game.step([{ move: 0 }]);
    assert.ok(game.ball.velocity.x < 0);
    assert.equal(game.pending, null);
    assert.equal(game.rally, 0);
    game.crossing(595, 605);
    assert.equal(game.rally, 0);

    const miss = new Game(undefined, mode);
    miss.phase = "live";
    Body.setPosition(miss.ball, { x: 100, y: T.floor - 23 });
    Body.setVelocity(miss.ball, { x: 0, y: 7 });
    for (let i = 0; i < 80; i++) miss.step([{ move: 0 }]);
    assert.equal(miss.rally, 0);
    assert.equal(miss.phase, "finished");
});

test("a real solo return crosses once and a far-side reflection carries no credit", () => {
  const game = new Game(undefined, "endless");
  let reflected = false;
  for (let step = 0; step < 720; step++) {
    game.step([{ move: step >= 116 && step < 156 ? 1 : 0 }]);
    reflected ||= game.trainingReturn;
    if (reflected && game.ball.position.x < 600) break;
  }
  assert.ok(reflected, "the player sent the first feed to the reflective floor");
  assert.ok(game.ball.position.x < 600, "the reflected ball returned to the player’s side");
  assert.equal(game.rally, 1);
});

test("Power Boost belongs to the last hitter and applies to exactly one connected power shot", () => {
  const game = live();
  const [player, opponent] = game.players;
  for (let i = 0; i < 3; i++) game.spawnPickup();
  assert.equal(game.pickup.type, "power");
  Object.assign(game.pickup, game.ball.position);
  game.lastTouch = player.i;
  game.updatePickup();
  assert.equal(player.powerBoost, true);
  assert.equal(opponent.powerBoost, false);

  game.step([{ move: 0, power: true }, { move: 0 }]);
  assert.equal(player.powerBoost, true, "a missed power attempt does not consume the boost");
  player.charge = 0;
  Body.setPosition(game.ball, { x: player.torso.position.x + 18, y: player.torso.position.y - 25 });
  game.touch(player, player.torso);
  assert.equal(player.powerBoost, true, "an ordinary return does not consume the boost");

  for (const expected of [21.25, 17]) {
    player.charge = T.powerMs;
    game.boostedThisStep = false;
    game.touch(player, player.torso);
    assert.ok(Math.abs(game.ball.speed - expected) < 1e-9);
    assert.equal(player.powerBoost, false);
  }

  player.powerBoost = true;
  game.round();
  assert.equal(game.players[0].powerBoost, false);
});
