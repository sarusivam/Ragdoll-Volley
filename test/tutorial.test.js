import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../physics.js";
import { Tutorial } from "../tutorial.js";

test("tutorial requires movement, both diving saves and timed power contact", () => {
  const game = new Game(undefined, "tutorial");
  const lesson = new Tutorial(game);
  let retried = false;
  const collected = new Set();
  for (let i = 0; i < 3600 && lesson.state !== "done"; i++) {
    const {index, state} = lesson;
    if (state === "retry") retried = true;
    lesson.step({
      move: index >= 7 ? 0 : index === 0 || index === 3 ? 1 : -1,
      jump: index === 2 && i % 20 === 0,
      dive: (index === 3 || index === 4) && state === "prompt",
      power: (index === 5 && state === "prompt") ||
        (index === 6 && retried && game.ball.position.y >= lesson.cue),
    });
    if (lesson.index < 7) assert.equal(game.pickup, null);
    if (game.pickupBurst) collected.add(game.pickupBurst.type);
  }
  assert.equal(lesson.index, 7);
  assert.equal(lesson.state, "done");
  assert.ok(retried);
  assert.deepEqual([...collected], ["growth"]);
  assert.deepEqual(game.score, [0,0]);
});

test("power lesson gives timing feedback and accepts one tap during slow motion", () => {
  const game = new Game(undefined, "tutorial");
  const lesson = new Tutorial(game);
  lesson.index = 6;
  lesson.prepare();
  lesson.step({power:true});
  assert.equal(lesson.feedback, "Too early");
  lesson.prepare();
  for (let i=0; i<400 && lesson.state !== "retry"; i++) lesson.step({});
  lesson.step({power:true});
  assert.equal(lesson.feedback, "Too late");
  lesson.prepare();
  for (let i=0; i<400 && !lesson.hitNow; i++) lesson.step({});
  for (let i=0; i<36; i++) lesson.step({});
  assert.ok(lesson.hitNow);
  lesson.step({power:true});
  for (let i=0; i<30; i++) lesson.step({});
  assert.equal(lesson.state, "success");
});

test("a wrong-way left dive leaves no frozen ball blocking the retry", () => {
  const game = new Game(undefined, "tutorial");
  const lesson = new Tutorial(game);
  lesson.index = 4;
  lesson.prepare();
  function waitForRing() {
    for (let i = 0; i < 600 && lesson.state !== "prompt"; i++) lesson.step({});
    assert.equal(lesson.state, "prompt");
  }
  waitForRing();
  lesson.step({move: 1, dive: true});
  assert.equal(lesson.state, "retry");
  waitForRing();
  lesson.step({move: -1, dive: true});
  for (let i = 0; i < 80 && lesson.state === "attempt"; i++) lesson.step({});
  assert.equal(lesson.state, "success");
});

test("the playable opening retries and advances only after a resolved real return", () => {
  const game = new Game(undefined, "tutorial");
  const lesson = new Tutorial(game, true);
  for (let i = 0; i < 300 && !lesson.opening.missed; i++) lesson.step({ move: 0 });
  assert.ok(lesson.opening.missed);
  assert.equal(lesson.index, 0);
  for (let i = 0; i < 300 && lesson.opening; i++) lesson.step({ move: i < 32 ? 1 : 0 });
  assert.equal(lesson.opening, null);
  assert.equal(lesson.index, 2);
});

test("the pickup feed retries closer after a miss and activates Growth on a real return", () => {
  const game = new Game(undefined, "tutorial");
  const lesson = new Tutorial(game);
  lesson.index = 7;
  lesson.prepare();
  const firstX = game.ball.position.x;
  for (let i = 0; i < 150 && lesson.state !== "retry"; i++) lesson.step({ move: 1 });
  assert.equal(lesson.state, "retry");
  for (let i = 0; i < 90 && lesson.state === "retry"; i++) lesson.step({ move: 0 });
  assert.ok(game.ball.position.x < firstX);
  assert.equal(game.lastTouch, null);
  for (let i = 0; i < 180 && lesson.state !== "done"; i++) lesson.step({ move: 0 });
  assert.equal(lesson.state, "done");
  assert.equal(game.pickupBurst?.type, "growth");
  assert.equal(game.lastTouch, 0);
  assert.ok(game.players[0].size > 1);
  assert.equal(game.stats.saves, 0);
  const time = game.engine.timing.timestamp;
  const growth = game.players[0].growthMs;
  for (let i = 0; i < 1200; i++) lesson.step({ move: 1, jump: true, power: true });
  assert.equal(lesson.state, "done");
  assert.equal(game.mode, "tutorial");
  assert.equal(game.engine.timing.timestamp, time);
  assert.equal(game.players[0].growthMs, growth);
});

test("touch tutorial accepts a dive release with no held movement in both directions", () => {
  const game = new Game(undefined, "tutorial");
  const lesson = new Tutorial(game, true, true);
  for (let i = 0; i < 300 && lesson.opening; i++)
    lesson.step({ move: i < 32 ? 1 : 0 });
  assert.equal(lesson.index, 2);
  lesson.step({ move: 0, jump: true });
  for (let i = 0; i < 300 && lesson.index === 2; i++) lesson.step({ move: 0 });
  assert.equal(lesson.index, 3);

  for (const direction of [1, -1]) {
    const index = lesson.index;
    for (let i = 0; i < 300 && !lesson.hitNow; i++) lesson.step({ move: 0 });
    assert.ok(lesson.hitNow);
    for (let i = 0; i < 10; i++) lesson.step({ move: direction });
    lesson.step({ move: 0, dive: true, diveDirection: direction });
    for (let i = 0; i < 300 && lesson.index === index; i++) lesson.step({ move: 0 });
    assert.equal(lesson.index, index + 1);
  }
});
