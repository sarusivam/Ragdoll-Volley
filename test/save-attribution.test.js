import test from "node:test";
import assert from "node:assert/strict";
import Matter from "matter-js";
import { Game } from "../physics.js";

const { Body } = Matter;

test("only a diving return after an opponent's resolved touch counts, for either player", () => {
  for (const side of [0, 1]) {
    for (const previous of [null, side, 1 - side]) {
      const sounds = [];
      const game = new Game(sound => sounds.push(sound));
      game.phase = "live";
      const player = game.players[side];
      if (previous !== null) {
        game.contact(game.players[previous], "tap");
        game.engine.timing.timestamp += 100;
        sounds.length = 0;
      }
      Body.setPosition(game.ball, { x: player.torso.position.x + 8, y: player.torso.position.y - 23 });
      Body.setVelocity(game.ball, { x: player.dir * -4, y: 2 });
      game.netHit = { time: game.engine.timing.timestamp };
      player.dive = 250;
      game.step([{ move: 0 }, { move: 0 }]);
      assert.equal(game.lastTouch, side);
      assert.ok(game.hit.scoop);
      assert.ok(game.ball.velocity.y < -9, "uncredited scoops still lift the ball");
      const credited = previous === 1 - side;
      assert.equal(game.hit.type, credited ? "save" : "tap");
      assert.equal(game.stats.saves, Number(credited));
      assert.deepEqual(game.sideStats.map(stats => stats.saves), [0, 1].map(i => Number(i === side && credited)));
      assert.deepEqual(sounds, [credited ? "save" : "tap"]);
    }
  }
});

test("an ordinary unresolved touch cannot give the next scoop save credit", () => {
  const game = new Game();
  const other = game.players[1];
  Body.setPosition(game.ball, { x: other.torso.position.x, y: other.torso.position.y + 20 });
  game.touch(other, other.torso);
  assert.equal(game.lastTouch, null);
  game.contact(game.players[0], "save");
  assert.equal(game.stats.saves, 0);
});
