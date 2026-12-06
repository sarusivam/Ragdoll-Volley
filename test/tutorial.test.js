import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../physics.js";
import { Tutorial } from "../tutorial.js";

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
  }
  assert.equal(lesson.index, 7);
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
