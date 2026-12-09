import test from "node:test";
import assert from "node:assert/strict";
import { Game, T } from "../physics.js";
import { applyResult, cupLockReason, emptyCareer, emptyRecord, openCareer, parseCareer } from "../career.js";

const result = (fields = {}) => ({
  id: "match-1", mode: "quick", difficulty: "easy", winner: 0, longest: 10,
  sides: [{ saves: 1, powered: 2 }, { saves: 3, powered: 4 }], champion: false, ...fields,
});

test("only eligible results count, with human solo stats and independent local sides", () => {
  const initial = emptyCareer();
  for (const mode of ["demo", "training", "tutorial"]) {
    assert.equal(applyResult(initial, result({ mode })).career, initial);
  }
  const solo = applyResult(initial, result()).career;
  assert.deepEqual(solo.solo["quick:easy"], { wins: 1, losses: 0, longest: 10, saves: 1, powered: 2, cups: 0 });
  assert.deepEqual(solo.local, [emptyRecord(), emptyRecord()]);
  const local = applyResult(solo, result({ id: "match-2", mode: "local", winner: 1 })).career;
  assert.equal(local.solo, solo.solo);
  assert.deepEqual(local.local, [
    { wins: 0, losses: 1, longest: 10, saves: 1, powered: 2, cups: 0 },
    { wins: 1, losses: 0, longest: 10, saves: 3, powered: 4, cups: 0 },
  ]);
  const classic = applyResult(local, result({ id: "match-3", mode: "bot", difficulty: "hard" })).career;
  assert.equal(classic.solo["bot:hard"].longest, 10);
  assert.equal(classic.solo["quick:easy"].wins, 1);
});

test("achievements and best rally notices are awarded once across reloads", () => {
  const sides = [{ saves: 0, powered: 0 }, { saves: 1, powered: 0 }];
  const first = applyResult(emptyCareer(), result({ sides, longest: 9 }));
  assert.deepEqual(first.career.unlocked, ["firstWin"]);
  assert.match(first.notices.join(), /New best rally/);
  const local = applyResult(first.career, result({ id: "local-1", sides, mode: "local" }));
  assert.deepEqual(local.career.unlocked, ["firstWin", "firstSave", "tenReturns"]);
  assert.deepEqual(local.unlocked.map(item => item.id), ["firstSave", "tenReturns"]);
  const restored = parseCareer(JSON.stringify(local.career));
  const duplicate = applyResult(restored, result({ id: "local-1", sides, mode: "local" }));
  assert.equal(duplicate.career, restored);
  assert.deepEqual(duplicate.notices, []);
  assert.deepEqual(duplicate.unlocked, []);
  const final = { id: "cup1:2", mode: "tournament", champion: true };
  const title = applyResult(restored, result(final), null);
  assert.deepEqual(title.career.unlocked, ["firstWin", "firstSave", "tenReturns", "cupChampion", "powerFinish"]);
  assert.deepEqual(applyResult(title.career, result(final), null).notices, []);
  const secondTitle = applyResult(title.career, result({ ...final, id: "cup2:2" }), null);
  assert.equal(secondTitle.career.solo["tournament:easy"].cups, 2);
  assert.deepEqual(secondTitle.notices, []);
  assert.deepEqual(secondTitle.unlocked, []);
});

test("a failed write preserves the former cup boundary and can retry its whole result", () => {
  let raw = null;
  let fail = false;
  const storage = () => ({
    getItem: () => raw,
    setItem: (_, value) => {
      if (fail) throw Error("blocked");
      raw = value;
    },
  });
  const store = openCareer(storage);
  const boundary = { version: 1, tier: 0, wins: 2, kit: "Sunset", runId: "cup1" };
  assert.equal(store.commit({ ...store.data, cup: boundary }), true);
  fail = true;
  const final = result({ id: "cup1:2", mode: "tournament", champion: true });
  assert.equal(store.commit(applyResult(store.data, final, null).career), false);
  assert.equal(store.data.solo["tournament:easy"].cups, 1);
  const fromDisk = openCareer(storage).data;
  assert.deepEqual(fromDisk.cup, boundary);
  assert.deepEqual(fromDisk.processed, []);
  fail = false;
  assert.equal(store.flush(), true);
  const restored = openCareer(storage).data;
  assert.equal(restored.cup, null);
  assert.equal(restored.solo["tournament:easy"].cups, 1);
  assert.equal(applyResult(restored, final, null).career, restored);
});

test("malformed, unsupported or incomplete progression loads empty and blocked storage stays playable", () => {
  for (const raw of ["{", "null", '{"version":1}', '{"version":2}',
    JSON.stringify({ ...emptyCareer(), local: [{ wins: 1 }, {}] }),
    JSON.stringify({ ...emptyCareer(), processed: [""] }),
    JSON.stringify({ ...emptyCareer(), cup: { version: 1, tier: 4, wins: 3, kit: "Sunset" } })]) {
    assert.deepEqual(parseCareer(raw), emptyCareer());
  }
  const store = openCareer(() => { throw Error("blocked"); });
  assert.equal(store.commit(applyResult(store.data, result()).career), false);
  assert.equal(store.data.solo["quick:easy"].wins, 1);
});

test("powered winners require the last resolved contact by the point scorer", () => {
  for (const [contact, touchedBack, side, expected] of [
    ["power", false, 0, 1], ["perfect", false, 1, 1], ["power", true, 0, 0], ["power", true, 1, 0],
    ["tap", false, 0, 0], [null, false, 1, 0],
  ]) {
    const game = new Game();
    game.phase = "live";
    if (contact) game.contact(game.players[side], contact);
    if (touchedBack) game.contact(game.players[1 - side], "tap");
    game.ball.position.x = side ? 120 : 1080;
    game.point();
    game.point();
    assert.equal(game.sideStats[side].powered, expected);
    assert.equal(game.sideStats[1 - side].powered, 0);
    game.round();
    assert.equal(game.hit, null);
  }
  const missed = new Game();
  missed.phase = "live";
  missed.step([{ move: 0, power: true }, { move: 0 }]);
  assert.equal(missed.players[0].charge, T.powerMs);
  assert.equal(missed.hit, null);
  missed.ball.position.x = 1000;
  missed.point();
  assert.equal(missed.sideStats[0].powered, 0);
  missed.reset();
  assert.deepEqual(missed.sideStats, [{ saves: 0, powered: 0 }, { saves: 0, powered: 0 }]);
});


test("existing totals backfill new achievements once and subsequent results use cumulative saves", () => {
  const old = emptyCareer();
  old.solo["quick:easy"] = { ...emptyRecord(), wins: 2, saves: 8, powered: 1 };
  old.local[1] = { ...emptyRecord(), wins: 1, saves: 1 };
  old.unlocked = ["firstSave"];
  let raw = JSON.stringify(old);
  let writes = 0;
  const storage = () => ({
    getItem: () => raw,
    setItem: (_, value) => { raw = value; writes++; },
  });
  const migrated = openCareer(storage).data;
  assert.deepEqual(migrated.unlocked, ["firstSave", "firstWin", "powerFinish"]);
  assert.deepEqual(openCareer(storage).data, migrated);
  assert.equal(writes, 1);
  const complete = result({ longest: 2, sides: [{ saves: 1, powered: 0 }, { saves: 8, powered: 8 }] });
  const update = applyResult(migrated, complete);
  assert.deepEqual(update.unlocked.map(item => item.id), ["saveSpecialist"]);
  assert.deepEqual(applyResult(update.career, complete).unlocked, []);
});

test("Classic completion unlocks City, and completed cups unlock tiers and pay their trophy bonuses once", () => {
  let career = emptyCareer();
  assert.equal(cupLockReason(career, 0), "Finish a Classic Match");
  career = applyResult(career, result({ mode: "quick" })).career;
  assert.equal(cupLockReason(career, 0), "Finish a Classic Match");
  career = applyResult(career, result({ id: "classic", mode: "bot", winner: 1 })).career;
  assert.equal(cupLockReason(career, 0), "");
  assert.equal(cupLockReason(career, 1), "Win City Cup");

  const tiers = ["easy", "normal", "hard", "elite"];
  const bonuses = [30, 60, 100, 150];
  for (const [tier, difficulty] of tiers.entries()) {
    assert.equal(cupLockReason(career, tier), "");
    if (tiers[tier + 1]) assert.ok(cupLockReason(career, tier + 1));
    const quarter = result({ id: difficulty + ":0", mode: "tournament", difficulty });
    const checkpoint = { version: 1, tier, wins: 1, kit: "Sunset", runId: difficulty };
    const resumed = applyResult(career, quarter, checkpoint);
    assert.deepEqual(parseCareer(JSON.stringify(resumed.career)).cup, checkpoint);
    assert.equal(resumed.cupBonus, 0);

    const final = { ...quarter, id: difficulty + ":2", champion: true };
    const champion = applyResult(resumed.career, final, null);
    assert.equal(champion.cupBonus, bonuses[tier]);
    assert.equal(champion.career.wallet.coins - resumed.career.wallet.coins, 15 + bonuses[tier]);
    assert.equal(applyResult(champion.career, final, null).career, champion.career);
    career = champion.career;
  }
});
