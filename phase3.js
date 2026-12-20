import { createCup } from "./tournament.js";

export const survivalOpponents = [0, 1, 2, 3].map(tier => {
  const cup = createCup(tier);
  return { kit: cup.opponents[0], difficulty: cup.difficulty };
});

export function advanceSurvival(run, id, won) {
  if (run.status !== "playing" || run.processed.includes(id)) return run;
  const beaten = run.beaten + Number(won);
  return { ...run, beaten, processed: [...run.processed, id],
    status: !won ? "lost" : beaten === survivalOpponents.length ? "complete" : "ready" };
}

export const chaosTuning = { magnetMs: 2400, magnetRange: 190, spring: 1.24, gravity: 1.24 };
export const chaosModifiers = [
  { name: "Magnet", icon: "magnet", description: "The nearer athlete on the ball’s half pulls it sideways.", duration: "First 2.4 seconds" },
  { name: "Spring Jump", icon: "spring", description: "Both athletes launch 24% faster on their first jump.", duration: "One jump each" },
  { name: "Heavy Ball", icon: "heavy", description: "Stronger gravity makes the ball drop sooner.", duration: "Until the point ends" },
];

export function chaosModifier(seed, point) {
  const offset = (seed >>> 0) % chaosModifiers.length;
  const stride = (seed >>> 2) % 2 ? 2 : 1;
  return (offset + point * stride) % chaosModifiers.length;
}

// Stable appearances are derived from the fixture order, so old saves resume with
// the same identities and every season surface can use the same kit object.
const seasonAppearances = [
  { skin: "#9c6048", hair: "#251e26", pattern: "stripe" },
  { skin: "#e2a982", hair: "#883e34", pattern: "sash" },
  { skin: "#684333", hair: "#21282e", pattern: "hoop" },
  { skin: "#c88962", hair: "#c98b42", pattern: "sash" },
];
export const seasonOpponents = survivalOpponents.map((rival, index) => ({
  difficulty: rival.difficulty, kit: { ...rival.kit, ...seasonAppearances[index] },
}));
const validGameScore = score => Array.isArray(score) && score.length === 2 &&
  score.every(n => Number.isInteger(n) && n >= 0 && n <= 10) && score.filter(n => n === 10).length === 1;

export function seasonStandings(scores) {
  const rows = Array.from({ length: 5 }, (_, seed) => ({ seed, played: 0, wins: 0, points: 0, difference: 0 }));
  const add = (left, right, [a, b]) => {
    for (const [row, delta] of [[rows[left], a - b], [rows[right], b - a]]) {
      row.played++;
      row.difference += delta;
      if (delta > 0) { row.wins++; row.points += 3; }
    }
  };
  for (const [index, score] of scores.slice(0, 4).entries()) {
    const seed = index + 1;
    add(0, seed, score);
    for (let rival = 1; rival < seed; rival++) add(rival, seed, [4 + (rival * seed) % 6, 10]);
  }
  return rows.sort((a, b) => b.points - a.points || b.difference - a.difference || a.seed - b.seed);
}

export function seasonStage(season) {
  const count = season.scores.length;
  if (count < 4) return { label: "League · Match " + (count + 1) + " of 4", opponent: count };
  const standings = seasonStandings(season.scores);
  if (!standings.slice(0, 2).some(row => row.seed === 0)) return { label: "Season ended" };
  if (count === 5) return { label: season.scores[4][0] === 10 ? "Season champion" : "Final lost" };
  return { label: "Championship Final", opponent: standings.find(row => row.seed !== 0).seed - 1 };
}

export function randomCourt(courts, previous, random = Math.random) {
  const choices = courts.filter(court => court !== previous);
  const eligible = choices.length ? choices : courts;
  return eligible[Math.floor(random() * eligible.length)];
}

export function assignSeasonCourt(season, courts, random = Math.random) {
  if (courts.includes(season.court) || seasonStage(season).opponent === undefined) return season;
  return { ...season, court: randomCourt(courts, undefined, random) };
}

export function advanceSeason(season, id, score) {
  if (id !== season.id + ":" + season.scores.length || seasonStage(season).opponent === undefined || !validGameScore(score)) return season;
  return { ...season, court: null, opponentJersey: null, scores: [...season.scores, [...score]],
    titles: season.titles + Number(season.scores.length === 4 && score[0] === 10) };
}

export function parseSeason(raw) {
  try {
    const data = JSON.parse(raw);
    if (typeof data?.id !== "string" || !/^[a-f0-9]{32}$/.test(data.id) || typeof data.kit !== "string" ||
        !Array.isArray(data.scores) || data.scores.length > 5 || !data.scores.every(validGameScore) ||
        !Number.isSafeInteger(data.titles) || data.titles < 0) return null;
    if (data.scores.length === 5 && seasonStage({ ...data, scores: data.scores.slice(0, 4) }).opponent === undefined) return null;
    return data;
  } catch { return null; }
}
