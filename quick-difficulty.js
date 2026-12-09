const firstLevel = 2;
export const maxQuickLevel = 6;
const quickRange = [0, maxQuickLevel, firstLevel];
const limit = (level, [min, max]) => Math.max(min, Math.min(max, level));

export function botRange(mode, difficulty) {
  if (mode === "quick") return quickRange;
  if (!["bot", "tournament", "survival", "season", "chaos"].includes(mode)) return null;
  if (difficulty === "elite") return [-1, 0, 0];
  if (difficulty === "easy" && ["tournament", "survival", "season"].includes(mode)) return [-2, 1, 0];
  return [-1, 1, 0];
}
const evidenceLimit = 3;

export function quickRating(data, range = quickRange) {
  if (!Number.isInteger(data?.level) || data.level !== limit(data.level, range) ||
      !Number.isInteger(data.matches) || data.matches < 0 || data.matches > 1000) {
    return { level: range[2], matches: 0, evidence: 0 };
  }
  const evidence = Number.isInteger(data.evidence) && Math.abs(data.evidence) < evidenceLimit ? data.evidence : 0;
  return { level: data.level, matches: data.matches, evidence };
}

export function quickCoach(saved, range = quickRange, shortMatch = false) {
  const rating = quickRating(saved, range);
  let { level } = rating;
  const windowSize = shortMatch ? 2 : range !== quickRange && rating.matches < 2 ? 3 : 4;
  const winningTrend = Math.min(3, windowSize);
  const recent = [];
  let pointsSinceChange = 0, totalReturns = 0;
  return {
    get level() { return level; },
    get returns() { return totalReturns; },
    point(score, winner, returns) {
      const lead = score[0] - score[1];
      recent.push({ won: winner === 0, returns });
      if (recent.length > windowSize) recent.shift();
      totalReturns += returns;
      pointsSinceChange++;
      if (recent.length < windowSize || pointsSinceChange < Math.min(windowSize, 3)) return;
      const wins = recent.filter(point => point.won).length;
      const productive = recent.filter(point => point.returns > 0).length;
      const landed = recent.reduce((sum, point) => sum + point.returns, 0);
      const direction = lead >= 2 && wins >= winningTrend && productive >= 2 && landed >= (shortMatch ? 2 : 4) ? 1 :
        lead <= -2 && wins <= windowSize - winningTrend && (shortMatch ? landed === 0 : landed <= 2 || (wins === 0 && productive <= 2)) ? -1 : 0;
      const next = limit(level + direction, range);
      if (next !== level) pointsSinceChange = 0;
      level = next;
    },
  };
}

export function afterQuickMatch(saved, score, returns, range = quickRange) {
  const { level, matches, evidence } = quickRating(saved, range);
  const [human, opponent] = score;
  const margin = human - opponent;
  const returnRate = returns / (human + opponent);
  // Accumulate recent, corroborated results. Close games decay the estimate toward neutral evidence.
  const result = margin >= 2 && returnRate >= .65 ? (margin >= 3 ? 2 : 1) :
    margin <= -2 && returnRate <= .45 ? (margin <= -3 ? -2 : -1) : 0;
  const total = result === 0 ? evidence - Math.sign(evidence) : evidence + result;
  const step = Math.abs(total) >= evidenceLimit ? Math.sign(total) : 0;
  return {
    level: limit(level + step, range),
    matches: Math.min(1000, matches + 1),
    evidence: step ? 0 : total,
  };
}
