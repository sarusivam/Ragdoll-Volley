import test from "node:test";
import assert from "node:assert/strict";
import Matter from "matter-js";
import { Game, T } from "../physics.js";
import { applyResult, emptyCareer, parseCareer } from "../career.js";
import { botController, internationalRunSpeed } from "../bot.js";
import { afterQuickMatch, botRange, quickCoach, quickRating } from "../quick-difficulty.js";
import { createCup } from "../tournament.js";

const { Body } = Matter;

function playPoints(coach, points, returns) {
  const score = [0, 0];
  return points.map(winner => {
    score[winner]++;
    coach.point(score, winner, returns);
    return coach.level;
  });
}

test("Quick Match needs a trend, spaces level changes, and respects both bounds", () => {
  assert.deepEqual(playPoints(quickCoach(), [0, 0, 0, 0, 0], 1), [2, 2, 2, 3, 3]);
  assert.deepEqual(playPoints(quickCoach(), [1, 1, 1, 1, 1], 0), [2, 2, 2, 1, 1]);
  assert.deepEqual(playPoints(quickCoach(), [0, 1, 0, 1, 0, 1, 0, 1], 1), Array(8).fill(2));
  assert.deepEqual(playPoints(quickCoach(), [0, 0, 1], 2), [2, 2, 2]);
  assert.deepEqual(playPoints(quickCoach({ level: 1, matches: 1 }), [1, 1, 1, 1, 1], 0), [1, 1, 1, 0, 0]);
  assert.deepEqual(playPoints(quickCoach({ level: 5, matches: 1 }), [0, 0, 0, 0, 0], 1), [5, 5, 5, 6, 6]);
});

test("completed matches distinguish repeated struggle, demonstrated control and close scores", () => {
  const sequence = (score, returns) => {
    let rating;
    return Array.from({ length: 6 }, () => {
      rating = afterQuickMatch(rating, score, returns);
      return rating.level;
    });
  };
  assert.deepEqual(sequence([0, 5], 1), [2, 1, 1, 0, 0, 0]);
  assert.deepEqual(sequence([5, 1], 6), [2, 3, 3, 4, 4, 5]);
  assert.deepEqual(sequence([5, 4], 8), [2, 2, 2, 2, 2, 2]);
  assert.deepEqual(sequence([5, 1], 0), [2, 2, 2, 2, 2, 2]);
  assert.equal(afterQuickMatch({ level: 2, matches: 400 }, [5, 0], 0).level, 2);
  assert.equal(afterQuickMatch(afterQuickMatch(undefined, [5, 1], 6), [0, 5], 0).evidence, 0);
});

test("a changed Quick rating takes effect at the next serve; Classic ignores it", () => {
  function prepare(game, bot, afterServe) {
    game.phase = "serve";
    bot(game);
    game.phase = "live";
    Body.setPosition(game.ball, { x: 1090, y: 180 });
    assert.equal(bot(game).move, 1);
    afterServe?.();
    Body.setPosition(game.ball, { x: 700, y: 180 });
    for (let tick = 1; tick < 40; tick++) {
      if (bot(game).move === -1) return tick;
    }
    assert.fail("Bot did not react");
  }
  const game = new Game(undefined, "quick");
  const coach = { level: 0 };
  const bot = botController(1, "easy", { quick: coach });
  const slow = prepare(game, bot, () => { coach.level = 6; });
  assert.ok(slow >= 26);
  assert.ok(prepare(game, bot) <= 11);
  const classic = new Game(undefined, "bot");
  assert.equal(
    prepare(classic, botController(1, "easy", { quick: coach })),
    prepare(classic, botController(1, "easy"))
  );
});

test("only deduplicated Quick Match results persist an estimate and old saves remain usable", () => {
  const result = { id: "result-1", mode: "quick", difficulty: "easy", winner: 0,
    score: [5, 1], returns: 5, longest: 4, sides: [{ saves: 0, powered: 0 }, { saves: 0, powered: 0 }] };
  const initial = parseCareer(JSON.stringify(emptyCareer()));
  assert.equal(initial.quickRating, undefined);
  const won = applyResult(initial, result).career;
  assert.deepEqual(won.quickRating, { level: 2, matches: 1, evidence: 2 });
  const loaded = parseCareer(JSON.stringify(won));
  assert.equal(applyResult(loaded, result).career, loaded);
  assert.equal(applyResult(loaded, { ...result, id: "classic", mode: "bot" }).career.quickRating, loaded.quickRating);
  const corrupt = parseCareer(JSON.stringify({ ...loaded, quickRating: { level: 80 } }));
  assert.deepEqual(corrupt.quickRating, quickRating());
  assert.equal(corrupt.solo["quick:easy"].wins, 1);
});

function realReturn(difficulty, round) {
  const game = new Game(undefined, "tournament");
  const bot = botController(1, difficulty, { international: round });
  if (round !== undefined) game.runMultipliers[1] = internationalRunSpeed[round];
  game.phase = "live";
  game.pickup = null;
  game.pickupTimer = 30000;
  Body.setPosition(game.ball, { x: 480, y: 190 });
  Body.setVelocity(game.ball, { x: 9, y: 1 });
  for (let tick = 0; tick < 110; tick++) {
    game.step([{ move: 0 }, bot(game)]);
    if (game.hit?.side === 1) return [tick, game.hit.type];
  }
  assert.fail("Bot did not return the controlled ball");
}

test("International round styles anticipate and upgrade an ordinary Country return", () => {
  const [country, type] = realReturn("hard");
  const [coverage, qf] = realReturn("elite", 0);
  const [attack, semi] = realReturn("elite", 1);
  const [aerial, final] = realReturn("elite", 2);
  assert.ok(Math.max(coverage, attack, aerial) < country);
  assert.deepEqual([type, qf, semi, final], ["tap", "tap", "perfect", "perfect"]);
  assert.deepEqual(createCup(3).opponents.map(kit => kit.strength), ["Deep coverage", "Quick spikes", "Aerial attacks"]);
  assert.ok(createCup(2).opponents.every(kit => kit.playStyle === undefined));
});

test("International uses active pickup reach and speed and saves Double Jump for reachable high balls", () => {
  function scenario(x, y, power = true) {
    const game = new Game(undefined, "tournament");
    game.phase = "live";
    const player = game.players[1];
    player.cool = power ? 0 : T.cooldown;
    Body.setPosition(game.ball, { x, y });
    Body.setVelocity(game.ball, { x: 0, y: 2 });
    return { game, player, choose: () => botController(1, "elite", { international: 2 })(game) };
  }
  const high = scenario(896, 105, false);
  for (const part of high.player.parts) Body.translate(part, { x: 0, y: -111 });
  assert.equal(high.choose().jump, false);
  high.player.airJump = true;
  assert.equal(high.choose().jump, true);
  high.game.step([{ move: 0 }, high.choose()]);
  assert.equal(high.player.airJump, false);

  const far = scenario(1100, 105);
  for (const part of far.player.parts) Body.translate(part, { x: 0, y: -111 });
  far.player.airJump = true;
  assert.equal(far.choose().jump, false);

  const growth = scenario(953, 330);
  assert.equal(growth.choose().power, false);
  Object.assign(growth.game.pickup, { type: "growth", x: 953, y: 330 });
  growth.game.lastTouch = 1;
  growth.game.updatePickup();
  assert.equal(growth.choose().power, true);
  growth.player.cool = 1;
  assert.equal(growth.choose().power, false);

  const speed = scenario(957, 337, false);
  speed.player.ground = 1;
  const normalSpeed = speed.game.runSpeed(speed.player);
  Object.assign(speed.game.pickup, { type: "speed", x: 957, y: 337 });
  speed.game.lastTouch = 1;
  speed.game.updatePickup();
  assert.equal(speed.game.runSpeed(speed.player), normalSpeed * T.speedMultiplier);
});

test("a well-timed player spike can score against an exposed International finalist", () => {
  const game = new Game(undefined, "tournament");
  game.runMultipliers[1] = internationalRunSpeed[2];
  game.phase = "live";
  game.pickup = null;
  game.pickupTimer = 30000;
  for (const part of game.players[0].parts) Body.translate(part, { x: 135, y: -220 });
  for (const part of game.players[1].parts) Body.translate(part, { x: 240, y: 0 });
  Body.setPosition(game.ball, { x: 459, y: 157 });
  Body.setVelocity(game.ball, { x: 0, y: 2 });
  const bot = botController(1, "elite", { international: 2 });
  game.step([{ move: 1, power: true }, bot(game)]);
  assert.equal(game.hit.type, "perfect");
  assert.ok(game.hit.vy > 0);
  for (let tick = 0; tick < 240 && game.phase === "live"; tick++) {
    game.step([{ move: 0 }, bot(game)]);
  }
  assert.deepEqual(game.score, [1, 0]);
  assert.equal(game.sideStats[0].powered, 1);
});

test("solo brackets stay bounded and only eligible modes receive adaptive ranges", () => {
  const modes = ["bot", "tournament", "survival", "season", "chaos"];
  for (const mode of modes) for (const difficulty of ["easy", "normal", "hard", "elite"]) {
    const range = botRange(mode, difficulty);
    const [minimum, maximum] = range;
    const beginner = quickCoach(undefined, range);
    const strong = quickCoach(undefined, range);
    const close = quickCoach(undefined, range);
    assert.equal(playPoints(beginner, Array(10).fill(1), 0).at(-1), minimum);
    assert.equal(playPoints(strong, Array(10).fill(0), 3).at(-1), maximum);
    assert.deepEqual(playPoints(close, [0, 1, 0, 1, 0, 1, 0, 1], 2), Array(8).fill(0));
    let rating;
    for (let i = 0; i < 10; i++) rating = afterQuickMatch(rating, [1, 10], 0, range);
    assert.equal(rating.level, minimum);
  }
  for (const mode of ["local", "training", "endless", "tutorial", "demo"]) assert.equal(botRange(mode, "normal"), null);
  assert.deepEqual(playPoints(quickCoach(undefined, botRange("survival", "easy")), [1, 1, 1], 0), [0, 0, -1]);
  assert.deepEqual(playPoints(quickCoach({ level: 0, matches: 2 }, botRange("survival", "easy")), [1, 1, 1], 0), [0, 0, 0]);
  assert.deepEqual(playPoints(quickCoach(undefined, botRange("survival", "easy"), true), [1, 1], 0), [0, -1]);
  assert.deepEqual(playPoints(quickCoach(undefined, botRange("survival", "easy"), true), [0, 0], 1), [0, 1]);
});

test("non-Quick adjustment changes reaction on serve without replacing the Classic preset", () => {
  function reaction(offset) {
    const game = new Game(undefined, "bot");
    const coach = { level: offset };
    const bot = botController(1, "normal", { coach });
    bot(game);
    game.phase = "live";
    Body.setPosition(game.ball, { x: 1090, y: 180 });
    assert.equal(bot(game).move, 1);
    coach.level = -offset;
    Body.setPosition(game.ball, { x: 700, y: 180 });
    for (let tick = 1; tick < 30; tick++) if (bot(game).move < 0) return tick;
    assert.fail("Classic bot did not respond");
  }
  assert.ok(reaction(-1) > reaction(0));
  assert.ok(reaction(0) > reaction(1));
});

test("pickup tactics scale with bot difficulty", () => {
  const game = new Game(undefined, "bot");
  game.phase = "live";
  const player = game.players[1];
  player.ground = 0;
  player.airJump = true;
  Body.setVelocity(player.torso, { x: 0, y: 2 });
  const { x, y } = player.torso.position;
  Body.setPosition(game.ball, { x: x + 63, y: y - 100 });
  Body.setVelocity(game.ball, { x: 0, y: 2 });
  assert.equal(botController(1, "easy")(game).jump, false);
  assert.equal(botController(1, "normal")(game).jump, false);
  assert.equal(botController(1, "hard")(game).jump, true);

  player.airJump = false;
  player.powerBoost = true;
  Body.setPosition(game.ball, { x: x + 20, y: y + 5 });
  assert.equal(botController(1, "easy")(game).power, false);
  assert.equal(botController(1, "normal")(game).power, true);
});
