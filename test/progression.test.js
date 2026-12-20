import test from "node:test";
import assert from "node:assert/strict";
import { shopKits } from "../jerseys.js";
import { applyResult, emptyCareer, openCareer, parseCareer } from "../career.js";
import { buyJersey, challengeFor, claimReward, dailyId, rewardKit } from "../progression.js";

test("ending coin testing resets the old balance once and keeps progression", () => {
  const { coinBalanceReset, ...oldSave } = emptyCareer();
  const id = dailyId(date(9));
  oldSave.unlocked = ["firstWin", "firstSave"];
  oldSave.processed = ["completed-match"];
  oldSave.wallet = { coins: 315, daily: { [id]: 1 }, claims: ["achievement:firstWin"], kits: [rewardKit.id] };
  const disk = storage(JSON.stringify(oldSave));
  const store = openCareer(() => disk);
  assert.deepEqual(store.data.wallet, { ...oldSave.wallet, coins: 0 });
  assert.deepEqual(store.data.processed, oldSave.processed);
  assert.equal(store.transact(data => buyJersey(data, "mint-rally")).status, "unaffordable");
  assert.deepEqual(store.transact(data => claimReward(data, "achievement:firstSave")), { status: "saved", amount: 10 });

  const reloaded = openCareer(() => disk);
  assert.equal(reloaded.data.wallet.coins, 10);
  assert.deepEqual(reloaded.data.wallet.kits, [rewardKit.id]);
  assert.equal(reloaded.transact(buyJersey).status, "owned");
});

const date = (day, hour = 12) => new Date(2026, 11, day, hour);
const result = (id, start, fields = {}) => ({
  id, challengeId: dailyId(start), mode: "quick", difficulty: "easy", winner: 1, longest: 3,
  sides: [{ saves: 0, powered: 0 }, { saves: 9, powered: 0 }], ...fields,
});
function storage(initial = null) {
  let raw = initial;
  return {
    fail: false,
    getItem: () => raw,
    setItem(_, value) { if (this.fail) throw Error("blocked"); raw = value; },
  };
}

test("rotation uses local dates and a match spanning midnight credits its start date", () => {
  const before = date(9, 23), after = date(10, 0);
  const quick = dailyId(before), saves = dailyId(after);
  assert.equal(quick, "daily:2026-12-09");
  assert.equal(challengeFor(quick).target, 1);
  assert.equal(challengeFor(saves).target, 5);
  assert.equal(challengeFor(dailyId(date(11))).target, 10);
  assert.equal(challengeFor(dailyId(date(12))), challengeFor(quick));
  assert.equal(challengeFor("daily:2026-02-30"), null);
  const disk = storage();
  const store = openCareer(() => disk);
  const match = result("across-midnight", before);
  const completed = applyResult(store.data, match, undefined, after);
  assert.deepEqual(completed.receipt, ["Match +10", "Daily Challenge · 1 / 1 match · Ready to Claim"]);
  store.commit(completed.career);
  const restored = openCareer(() => disk);
  assert.deepEqual(restored.data.wallet.daily, { [quick]: 1 });
  assert.equal(applyResult(restored.data, match, undefined, after).career, restored.data);
  assert.equal(restored.transact(data => claimReward(data, quick)).status, "saved");
  assert.equal(store.transact(data => claimReward(data, quick)).status, "claimed");
  assert.equal(store.data.wallet.coins, 25);
});

test("only solo results earn, saves accumulate, and returns use one rally", () => {
  const start = date(10), id = dailyId(start);
  const initial = emptyCareer();
  for (const mode of ["demo", "training", "tutorial", "first", "local"]) {
    const ignored = applyResult(initial, result(mode, start, { mode }), undefined, start);
    assert.deepEqual(ignored.career.wallet, initial.wallet);
  }
  const first = result("classic", start, { mode: "bot", sides: [{ saves: 3, powered: 0 }, { saves: 5, powered: 0 }] });
  const one = applyResult(initial, first, undefined, start).career;
  assert.equal(one.wallet.daily[id], 3);
  const reloaded = parseCareer(JSON.stringify(one));
  assert.equal(reloaded.wallet.daily[id], 3);
  const cup = result("cup:0", start, { mode: "tournament", winner: 0, sides: [{ saves: 2, powered: 0 }, { saves: 0, powered: 0 }] });
  const two = applyResult(reloaded, cup, null, start);
  assert.equal(two.career.wallet.daily[id], 5);
  assert.equal(two.career.wallet.coins, 25);
  assert.equal(two.receipt[0], "Match +10 · Win +5");
  assert.equal(applyResult(two.career, cup, null, start).career, two.career);

  const tomorrow = date(11);
  const short = result("short", tomorrow, { longest: 6 });
  const partial = applyResult(one, short, undefined, tomorrow).career;
  assert.equal(partial.wallet.daily[id], undefined);
  const again = applyResult(partial, { ...short, id: "short-again" }, undefined, tomorrow).career;
  assert.equal(again.wallet.daily[dailyId(tomorrow)], 6);
  const long = applyResult(again, { ...short, id: "long", longest: 10 }, undefined, tomorrow).career;
  assert.equal(long.wallet.daily[dailyId(tomorrow)], 10);
});

test("claims migrate from version 1 and failed writes leave both transactions retryable", () => {
  const { wallet, ...original } = emptyCareer();
  const cup = { version: 1, tier: 0, wins: 2, kit: "Sunset", runId: "old" };
  const disk = storage(JSON.stringify({ ...original, version: 1, cup, unlocked: ["firstSave"], processed: ["old-result"] }));
  const store = openCareer(() => disk);
  assert.deepEqual(store.data.wallet, wallet);
  assert.equal(store.data.version, 2);
  assert.deepEqual(store.data.cup, cup);
  assert.deepEqual(store.data.processed, ["old-result"]);
  assert.equal(store.transact(buyJersey).status, "unaffordable");
  const claim = career => claimReward(career, "achievement:firstSave");
  disk.fail = true;
  assert.equal(store.transact(claim).status, "failed");
  assert.deepEqual(store.data.wallet, wallet);
  disk.fail = false;
  assert.equal(store.transact(claim).status, "saved");
  assert.equal(store.transact(claim).status, "claimed");
  const today = date(9);
  for (const id of ["loss-a", "loss-b"]) {
    store.commit(applyResult(store.data, result(id, today), undefined, today).career);
  }
  assert.equal(store.data.wallet.coins, 30);
  store.commit({ ...store.data, wallet: { ...store.data.wallet, coins: rewardKit.price } });
  disk.fail = true;
  assert.equal(store.transact(buyJersey).status, "failed");
  assert.equal(store.data.wallet.coins, rewardKit.price);
  assert.deepEqual(store.data.wallet.kits, []);
  disk.fail = false;
  const other = openCareer(() => disk);
  assert.equal(store.transact(buyJersey).status, "saved");
  assert.equal(other.transact(buyJersey).status, "owned");
  assert.equal(other.data.wallet.coins, 0);
  assert.deepEqual(other.data.wallet.kits, [rewardKit.id]);
});

test("invalid wallet fields are sanitized without discarding valid career data", () => {
  const original = { ...emptyCareer(), unlocked: ["firstSave"], processed: ["kept"] };
  const migrated = parseCareer(JSON.stringify({ ...original, wallet: {
    coins: -4, claims: ["achievement:firstSave", "achievement:firstWin", "daily:2026-12-09"],
    daily: { "daily:2026-12-09": 2 }, kits: ["made-up-kit"],
  } }));
  assert.deepEqual(migrated, { ...original, wallet: { coins: 0, claims: ["achievement:firstSave"], daily: {}, kits: [] } });
});


test("the displayed jersey price is the one-time debit for that design", () => {
  const storageInstance = storage();
  const store = openCareer(() => storageInstance);
  const kit = shopKits.find(item => item.name === "Mint Rally");
  assert.equal(kit.price, 100);
  assert.equal(store.transact(data => buyJersey(data, "unknown")).status, "unavailable");
  assert.equal(store.transact(data => buyJersey(data, kit.id)).status, "unaffordable");
  store.commit({ ...store.data, wallet: { ...store.data.wallet, coins: kit.price + 1 } });
  assert.equal(store.transact(data => buyJersey(data, kit.id)).amount, kit.price);
  assert.equal(store.transact(data => buyJersey(data, kit.id)).status, "owned");
  assert.equal(store.data.wallet.coins, 1);
  assert.deepEqual(openCareer(() => storageInstance).data.wallet.kits, [kit.id]);
});
