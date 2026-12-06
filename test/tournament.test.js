import test from "node:test";
import assert from "node:assert/strict";
import { createCup, finishRound, homeKits } from "../tournament.js";
import { Game, T } from "../physics.js";
test("four knockout tiers use distinct rivals and advance only on wins", () => {
  const names = new Set(), levels = new Set();
  for (let i = 0; i < 4; i++) {
    const cup = createCup(i);
    levels.add(cup.difficulty);
    for (const rival of cup.opponents) {
      names.add(rival.name);
      cup.status = "playing";
      finishRound(cup, true);
    }
    assert.equal(cup.status, "champion");
    assert.equal(cup.wins, 3);
    const lost = createCup(i);
    lost.status = "playing";
    finishRound(lost, false);
    assert.equal(lost.status, "out");
    assert.equal(lost.wins, 0);
  }
  assert.equal(names.size, 12);
  assert.equal(levels.size, 4);
});
test("tournament preserves kits between serves and reports winner after celebration", () => {
  const kits = [homeKits[1], createCup(2).opponents[2]];
  const g = new Game(undefined, "tournament", kits);
  g.round();
  assert.deepEqual(g.players.map(p => p.kit), kits);
  g.phase = "live";
  g.score[1] = T.winningScore - 1;
  g.point();
  g.timer = T.dt;
  g.step([]);
  assert.equal(g.phase, "finished");
  assert.equal(g.server, 1);
});

test("hard and elite defenders intercept a fast low drive and learn from a missed lane", async () => {
  const { botController } = await import("../bot.js");
  const { default: Matter } = await import("matter-js");
  for (const difficulty of ["hard", "elite"]) {
    const g = new Game(), defend = botController(1, difficulty);
    g.phase = "live";
    g.lastTouch = 0;
    Matter.Body.setPosition(g.ball, {x: 550, y: 225});
    Matter.Body.setVelocity(g.ball, {x: 16, y: 4});
    for (let i = 0; i < 110 && g.lastTouch !== 1; i++) g.step([{move:0}, defend(g)]);
    assert.equal(g.lastTouch, 1);
    // A missed deep drive shifts the next receiving position toward that lane.
    g.lastTouch = 0;
    Matter.Body.setPosition(g.ball, {x:1090,y:385});
    Matter.Body.setVelocity(g.ball, {x:8,y:4});
    for(let i=0;i<8;i++) defend(g);
    g.phase="point"; g.server=0; defend(g);
    g.round();
    Matter.Body.setPosition(g.players[1].torso,{x:846,y:365});
    assert.equal(defend(g).move,1);
  }
});
