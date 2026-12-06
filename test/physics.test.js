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

test("either side breaks into six falling pieces and returns joined for the serve", () => {
  for (const side of [0, 1]) {
    const g = live();
    Body.setPosition(g.ball, { x: side ? 1060 : 140, y: T.floor - 21 });
    g.step(idle());
    const loser = g.players[side];
    assert.equal(loser.parts.length, 6);
    assert.deepEqual(Matter.Composite.allConstraints(g.engine.world), g.players[1 - side].joints);
    for (let i = 0; i < 30; i++) g.step(idle());
    const head = loser.limbs[0], peakSample = head.position.y;
    assert.ok(Math.abs(loser.limbs[1].position.x - loser.limbs[2].position.x) > 100);
    for (let i = 0; i < 110; i++) g.step(idle());
    assert.ok(head.position.y > peakSample + 30);
    while (g.phase === "point") g.step(idle());
    assert.equal(Matter.Composite.allConstraints(g.engine.world).length, 10);
    assert.equal(g.score[1 - side], 1);
  }
});

test("only the last hitter earns growth and the physics bodies return to normal size", () => {
  const g = live(), p = g.players[1], head = p.limbs[0], radius = head.circleRadius;
  Body.setPosition(g.ball, { x: g.pickup.x, y: g.pickup.y });
  g.step(idle());
  assert.ok(g.pickup);
  g.touch(g.players[0], g.players[0].torso);
  g.touch(p, p.torso);
  g.step(idle());
  assert.equal(g.pickup, null);
  assert.equal(head.circleRadius, radius * 1.2);
  assert.equal(g.players[0].size, 1);
  p.growthMs = T.dt;
  g.step(idle());
  assert.equal(head.circleRadius, radius);
});

test("jump pickup grants exactly one airborne jump and speed pickup accelerates its owner", () => {
  const g = live(), p = g.players[0];
  g.spawnPickup();
  assert.equal(g.pickup.type, "jump");
  g.touch(p, p.torso);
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

test("training returns far-side floor hits over the net and resets on a home-side miss", () => {
  for (const x of [628, 870, 1170]) {
    const g = new Game(undefined, "training");
    g.phase = "live";
    Body.setPosition(g.ball, { x, y: T.floor - 22 });
    Body.setVelocity(g.ball, { x: 2, y: 6 });
    for (let i = 0; i < 320 && g.ball.position.x >= 600; i++) g.step(idle());
    assert.equal(g.phase, "live");
    assert.ok(g.ball.position.x < 600 && g.ball.position.y < T.netTop - 20);
    Body.setPosition(g.ball, { x: 100, y: T.floor - 22 });
    Body.setVelocity(g.ball, { x: 0, y: 6 });
    g.step(idle());
    assert.equal(g.phase, "point");
    assert.deepEqual(g.score, [0, 0]);
  }
});
