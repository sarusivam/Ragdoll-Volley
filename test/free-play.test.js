import test from "node:test";
import assert from "node:assert/strict";
import Matter from "matter-js";
import { Game, T } from "../physics.js";

const { Body, Composite } = Matter;

test("Free Play starts live and replaces a grounded ball once on either side", () => {
  const game = new Game(undefined, "training");
  assert.equal(game.players.length, 1);
  assert.equal(game.competitive, false);
  assert.equal(game.phase, "live");

  for (const x of [95, 975, 95]) {
    const athlete = game.players[0];
    const grounded = game.ball;
    Body.setPosition(grounded, { x, y: T.floor - grounded.circleRadius + 1 });
    Body.setVelocity(grounded, { x: 0, y: 5 });
    game.step([{ move: 0 }]);
    assert.equal(game.phase, "feed");
    assert.equal(Composite.allBodies(game.engine.world).includes(grounded), false);
    const start = athlete.torso.position.x;
    for (let i = 0; i < 20; i++) game.step([{ move: 1 }]);
    assert.equal(game.phase, "feed");
    assert.ok(athlete.torso.position.x > start + 5);
    for (let i = 0; i < 30; i++) game.step([{ move: 0 }]);
    assert.equal(game.phase, "live");
    assert.notEqual(game.ball, grounded);
    assert.equal(game.players[0], athlete);
    assert.equal(Composite.allBodies(game.engine.world).filter(body => body.circleRadius === 22).length, 1);
    assert.equal(game.lastTouch, null);
    assert.deepEqual(game.score, [0, 0]);
  }
});
