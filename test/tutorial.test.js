import test from "node:test";
import assert from "node:assert/strict";
import { Game, T } from "../physics.js";
import { Tutorial, lessons } from "../tutorial.js";

test("tutorial requires movement, both diving saves and timed power contact", () => {
  const game = new Game(undefined, "tutorial");
  const lesson = new Tutorial(game);
  let retried = false;
  for (let i = 0; i < 3600 && lesson.state !== "done"; i++) {
    const {index, state} = lesson;
    if (state === "retry") retried = true;
    lesson.step({
      move: index === 0 || index === 3 ? 1 : -1,
      jump: index === 2 && i % 20 === 0,
      dive: (index === 3 || index === 4) && state === "prompt",
      power: (index === 5 && state === "prompt") ||
        (index === 6 && retried && game.ball.position.y >= lesson.cue),
    });
    assert.equal(game.pickup, null);
    assert.equal(game.pickupBurst, null);
  }
  assert.equal(lesson.index, lessons.length);
  assert.equal(lesson.state, "done");
  assert.ok(retried);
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

test("a first visit waits for the match choice and can continue into practice", () => {
  const game = new Game(undefined, "tutorial");
  const lesson = new Tutorial(game, true, false, true);
  for (let i = 0; i < 360 && lesson.state !== "choice"; i++)
    lesson.step({ move: i < 32 ? 1 : 0, power: true });
  assert.equal(lesson.state, "choice");
  assert.equal(game.hit?.side, 0);
  assert.equal(game.hit?.type, "tap");
  assert.deepEqual(game.score, [0, 0]);
  lesson.continueLessons();
  assert.equal(lesson.opening, null);
  assert.equal(lesson.index, 2);
  assert.equal(lesson.state, "ready");
});

test("the first Quick Match lob clears the net and offers a credited diving save", () => {
  const game = new Game(undefined, "quick");
  game.prepareQuickOpening();
  game.timer = T.dt;
  game.step([{ move: 0 }, { move: 0 }]);
  assert.equal(game.lastTouch, 1);
  assert.equal(game.quickOpening, "incoming");

  const launch = game.hit.time;
  let dived = false;
  for (let i = 0; i < 160 && game.quickOpening; i++) {
    const dive = !dived && game.engine.timing.timestamp - launch >= 875;
    if (dive) dived = true;
    game.step([{ move: 0, dive }, { move: 0 }]);
  }
  assert.equal(game.quickOpening, null);
  assert.equal(game.netHit, null);
  assert.equal(game.hit?.type, "save");
  assert.equal(game.sideStats[0].saves, 1);
  game.round();
  assert.equal(game.quickOpening, null);
  assert.equal(game.phase, "serve");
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
