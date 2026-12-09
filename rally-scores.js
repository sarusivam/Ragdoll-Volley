import { gameStorage } from "./storage.js";
const key = "volley-endless-scores";
const legacyKey = "volley-endless-best";
const limit = 5;
const validScore = score => Number.isSafeInteger(score) && score > 0;
const rank = scores => scores.filter(validScore).sort((a, b) => b - a).slice(0, limit);

export function openRallyScores(storage = gameStorage) {
  let saved = [];
  let pending = [];

  function read() {
    try {
      const source = storage();
      const raw = source.getItem(key);
      const scores = raw === null ? null : JSON.parse(raw);
      saved = Array.isArray(scores) ? rank(scores) : rank([Number(source.getItem(legacyKey))]);
    } catch {
      // Keep the last readable scores while storage is unavailable.
    }
    return rank([...saved, ...pending]);
  }

  return {
    get scores() { return read(); },
    record(streak) {
      const previousBest = read()[0] ?? 0;
      if (!validScore(streak)) return false;
      pending = rank([...pending, streak]);
      const next = rank([...saved, ...pending]);
      try {
        storage().setItem(key, JSON.stringify(next));
        saved = next;
        pending = [];
      } catch {
        // The score remains visible for this session.
      }
      return streak > previousBest;
    },
  };
}
