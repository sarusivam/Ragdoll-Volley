import test from "node:test";
import assert from "node:assert/strict";
import { advanceSurvival, survivalOpponents } from "../phase3.js";
import { chooseOpponentJersey, dressOpponent, shopKits } from "../jerseys.js";
import { createCup, cupBoundary, validateCup } from "../tournament.js";

test("bot jersey draws exclude the human and last design and preserve rival identity", () => {
  const human = shopKits[0], previous = shopKits[1];
  const draws = shopKits.map((_, i) => chooseOpponentJersey(human, previous.name, () => i / shopKits.length));
  assert.equal(new Set(draws).size, shopKits.length - 2);
  assert.ok(draws.every(kit => kit !== human && kit !== previous));
  const rival = survivalOpponents[3].kit;
  const dressed = dressOpponent(rival, draws[0]);
  for (const key of ["name", "skin", "hair", "playStyle", "strength"]) assert.equal(dressed[key], rival[key]);
  assert.equal(dressed.jersey, draws[0].name);
  assert.equal(dressed.shirt, draws[0].shirt);
});

test("cup checkpoints carry the active jersey and accept earlier saves", () => {
  const cup = createCup(0);
  const human = shopKits[0];
  const earlier = cupBoundary(cup, human);
  cup.opponentJersey = chooseOpponentJersey(human, undefined, () => 0).name;
  const resumed = JSON.parse(JSON.stringify(cupBoundary(cup, human)));
  assert.ok(validateCup(earlier, shopKits));
  assert.ok(validateCup(resumed, shopKits));
  assert.equal(resumed.opponentJersey, cup.opponentJersey);
});

test("Survival advances once per round and ends at Elite or defeat", () => {
  let run = { beaten: 0, processed: [], status: "ready" };
  assert.deepEqual(survivalOpponents.map(rival => rival.difficulty), ["easy", "normal", "hard", "elite"]);
  for (let i = 0; i < 4; i++) {
    run = advanceSurvival({ ...run, status: "playing" }, String(i), true);
    assert.equal(run.beaten, i + 1);
    assert.equal(advanceSurvival(run, String(i), true), run);
  }
  assert.equal(run.status, "complete");
  assert.equal(advanceSurvival({ beaten: 0, processed: [], status: "playing" }, "loss", false).status, "lost");
});

test("Chaos seeds are repeatable and cycle through all three modifiers", async () => {
  const { chaosModifier } = await import("../phase3.js");
  const { Game } = await import("../physics.js");
  for (const seed of [0, 16, 77]) {
    const game = new Game(undefined, "chaos", [], seed);
    const expected = [0, 1, 2].map(point => chaosModifier(seed, point));
    assert.equal(new Set(expected).size, 3);
    for (const modifier of expected) {
      assert.equal(game.modifier, modifier);
      game.phase = "live";
      game.point();
      assert.equal(game.modifier, null);
      game.round();
      assert.deepEqual(game.springUsed, [false, false]);
    }
    assert.equal(new Game(undefined, "local").modifier, null);
  }
});

test("Chaos effects work on either half with capped pull and a single spring jump", async () => {
  const { Game, T } = await import("../physics.js");
  const { default: Matter } = await import("matter-js");
  for (const side of [0, 1]) {
    const game = new Game(undefined, "chaos");
    const player = game.players[side];
    game.phase = "live";
    game.modifier = 0;
    Matter.Body.setPosition(game.ball, { x: player.torso.position.x + (side ? -70 : 70), y: 105 });
    game.step([{ move: 0 }, { move: 0 }]);
    assert.ok(game.ball.velocity.x * (side ? 1 : -1) > 0);
    assert.ok(Math.abs(game.ball.velocity.x) < T.speedCap);
    game.modifier = 1;
    player.ground = T.groundGraceMs;
    game.step([0, 1].map(i => ({ move: 0, jump: i === side })));
    assert.deepEqual(game.springUsed, [side === 0, side === 1]);
    const heavy = new Game(undefined, "chaos"), normal = new Game();
    for (const g of [heavy, normal]) {
      g.phase = "live";
      Matter.Body.setPosition(g.ball, { x: side ? 850 : 350, y: 100 });
    }
    heavy.modifier = 2;
    heavy.step([{move:0},{move:0}]); normal.step([{move:0},{move:0}]);
    assert.ok(heavy.ball.velocity.y > normal.ball.velocity.y);
  }
});

test("Season standings break ties by seed and checkpoints reject stale results", async () => {
  const { parseSeason, advanceSeason, seasonStandings, seasonStage } = await import("../phase3.js");
  assert.deepEqual(seasonStandings([]).map(row => row.seed), [0, 1, 2, 3, 4]);
  const tied = [[10,0],[0,10],[10,0],[4,10]];
  const table = seasonStandings(tied);
  assert.equal(table[1].points, table[2].points);
  assert.equal(table[1].difference, table[2].difference);
  assert.equal(table[1].seed, 0);
  assert.equal(seasonStage({ scores: tied }).label, "Championship Final");
  let season = { id: "a".repeat(32), kit: "Sunset", scores: [], titles: 0 };
  for (let i=0; i<5; i++) {
    const round = season.id + ":" + i;
    season = parseSeason(JSON.stringify(advanceSeason(season, round, [10, 3])));
    assert.equal(season.scores.length, i+1);
    assert.equal(advanceSeason(season, round, [10, 3]), season);
  }
  assert.equal(season.titles, 1);
  assert.equal(seasonStage(season).label, "Season champion");
});

test("random draws avoid a Quick Match repeat and a season court sticks until the result", async () => {
  const { randomCourt, assignSeasonCourt, parseSeason, advanceSeason } = await import("../phase3.js");
  const courts = ["beach", "moon", "rain"];
  assert.equal(randomCourt(courts, "beach", () => 0), "moon");
  assert.equal(randomCourt(["beach"], "beach"), "beach");
  const old = parseSeason(JSON.stringify({ id: "b".repeat(32), kit: "Sunset", scores: [], titles: 0 }));
  const assigned = { ...assignSeasonCourt(old, courts, () => .99), opponentJersey: "Mint Rally" };
  assert.equal(assigned.court, "rain");
  const resumed = parseSeason(JSON.stringify(assigned));
  assert.equal(assignSeasonCourt(resumed, courts, () => 0), resumed);
  assert.equal(resumed.opponentJersey, "Mint Rally");
  const next = advanceSeason(resumed, resumed.id + ":0", [10, 4]);
  assert.equal(next.opponentJersey, null);
  assert.equal(assignSeasonCourt(next, courts, () => 0).court, "beach");
  const run = { beaten: 0, processed: [], status: "playing", court: "moon" };
  assert.equal(advanceSurvival(run, "win", true).court, "moon");
});
