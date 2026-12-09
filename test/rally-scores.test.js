import test from "node:test";
import assert from "node:assert/strict";
import { openRallyScores } from "../rally-scores.js";

test("ranked runs carry over the old best, preserve ties and survive a reload", () => {
  const values = new Map([["volley-endless-best", "12"]]);
  const storage = () => ({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) });
  const table = openRallyScores(storage);
  assert.deepEqual(table.scores, [12]);
  assert.equal(table.record(0), false);
  assert.equal(table.record(4), false);
  assert.equal(table.record(15), true);
  for (const score of [10, 10, 8, 2, -1, 1.5]) table.record(score);
  assert.deepEqual(openRallyScores(storage).scores, [15, 12, 10, 10, 8]);
});

test("a blocked score write keeps the score in session and never repeats it when storage recovers", () => {
  const values = new Map();
  let blocked = true;
  const storage = () => ({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      if (blocked) throw new Error("blocked");
      values.set(key, value);
    },
  });
  const table = openRallyScores(storage);
  table.record(7);
  assert.deepEqual(table.scores, [7]);
  blocked = false;
  table.record(5);
  assert.deepEqual(table.scores, [7, 5]);
});
