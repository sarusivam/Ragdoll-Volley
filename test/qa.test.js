import test from "node:test";
import assert from "node:assert/strict";
import { memoryStorage } from "../storage.js";
import { openCareer } from "../career.js";
import { claimReward } from "../progression.js";
import { openRallyScores } from "../rally-scores.js";
import { groups, scenarios } from "../qa/scenarios.js";

test("temporary stores isolate wallet, scores and checkpoints between previews", () => {
  const real = memoryStorage();
  real.setItem("volley-season", "real checkpoint");
  const preview = memoryStorage();
  const career = openCareer(() => preview);
  career.commit({ ...career.data, unlocked: ["firstWin"] });
  assert.equal(career.transact(data => claimReward(data, "achievement:firstWin")).amount, 10);
  assert.equal(career.transact(data => claimReward(data, "achievement:firstWin")).status, "claimed");
  openRallyScores(() => preview).record(27);
  preview.setItem("volley-season", "temporary checkpoint");
  assert.equal(real.getItem("volley-season"), "real checkpoint");
  assert.equal(openCareer(() => real).data.wallet.coins, 0);
  assert.deepEqual(openRallyScores(() => real).scores, []);
  assert.equal(openCareer(() => memoryStorage()).data.wallet.coins, 0);
});

test("every numbered cup has unique round, elimination and title URLs", () => {
  assert.equal(scenarios.size, groups.flatMap(([, entries]) => entries).length);
  for (let tier = 0; tier < 4; tier++) {
    const cup = [...scenarios.values()].filter(item => item.tier === tier);
    assert.deepEqual(cup.map(item => item.round), [0, 1, 2]);
    assert.deepEqual(cup.map(item => item.score[0] === 10), [true, false, true]);
  }
});
