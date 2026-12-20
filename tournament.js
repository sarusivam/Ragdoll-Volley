import { gameStorage } from "./storage.js";
export const cups = ["City", "State", "Country", "International"];
export const rounds = ["Quarterfinal", "Semifinal", "Final"];
export const cupDifficulties = ["easy", "normal", "hard", "elite"];
export const cupAwards = [
  { name: "Bronze", coins: 30, light: "#ffd6ab", shade: "#e9a176", fill: "#c57a47", edge: "#71402a" },
  { name: "Silver", coins: 60, light: "#e1edf4", shade: "#b2cad7", fill: "#b8ccd9", edge: "#4d6777" },
  { name: "Gold", coins: 100, light: "#ffdf75", shade: "#ecc041", fill: "#ffda45", edge: "#6c411c" },
  { name: "Diamond", coins: 150, light: "#dbfbff", shade: "#9fdaf0", fill: "#83e1f8", edge: "#235f80" },
];

function kit(name, number, shirt, trim, skin, hair, pattern, shorts = shirt) {
  return { name, number, shirt, trim, skin, hair, pattern, shorts };
}
export const homeKits = [
  kit("Sunset", "01", "#df734c", "#ffe4a3", "#bf805a", "#533829", "sash", "#894b41"),
  kit("Lagoon", "08", "#248d90", "#c2f4df", "#86543e", "#322c34", "stripe", "#265f67"),
  kit("Orchid", "17", "#976396", "#ffdbbb", "#e6ad86", "#7d4934", "hoop", "#543853"),
];
const rivals = [
  ["Piper", "#4287a8", "#ddf3d2"], ["Rio", "#a04c44", "#ffd16c"], ["Nori", "#4b8266", "#ebde93"],
  ["Jules", "#99527a", "#ffc6a0"], ["Sol", "#cc7942", "#fff2aa"], ["Kit", "#526fa2", "#def2ff"],
  ["Ari", "#586d49", "#e5d473"], ["Lux", "#685995", "#d8ccff"], ["Mika", "#267d80", "#fae4aa"],
  ["Tavi", "#a8526a", "#f6d7bb"], ["Remy", "#435b75", "#8bdacd"], ["Indra", "#765334", "#ffce66"],
].map(([name, shirt, trim], index) => kit(name, String(index + 11), shirt, trim,
  ["#905d43", "#dc9c72", "#b47b58", "#794d3c", "#efbd94"][index % 5],
  ["#342e32", "#684632", "#4c342f", "#9a6742"][index % 4],
  ["stripe", "sash", "hoop"][index % 3]));

const international = [
  { playStyle: 0, strength: "Deep coverage" },
  { playStyle: 1, strength: "Quick spikes" },
  { playStyle: 2, strength: "Aerial attacks" },
];
international.forEach((traits, index) => Object.assign(rivals[9 + index], traits));

export function createCup(tier) {
  return { tier, difficulty: cupDifficulties[tier], opponents: rivals.slice(tier * 3, tier * 3 + 3),
    wins: 0, status: "ready" };
}
export function finishRound(cup, won) {
  if (cup.status !== "playing") return;
  if (won) cup.wins++;
  cup.status = !won ? "out" : cup.wins === rounds.length ? "champion" : "ready";
}

// Opponent order stays fixed by tier. The optional run ID extends old version 1 boundaries.
export function cupBoundary(cup, kit) {
  if (cup.status !== "ready") return null;
  const data = { version: 1, tier: cup.tier, wins: cup.wins, kit: kit.name };
  if (cup.runId) data.runId = cup.runId;
  if (cup.opponentJersey) data.opponentJersey = cup.opponentJersey;
  return data;
}

export function validateCup(data, kits) {
  return data?.version === 1 && Number.isInteger(data.tier) && cups[data.tier] &&
    Number.isInteger(data.wins) && data.wins >= 0 && data.wins < rounds.length &&
    typeof data.kit === "string" && data.kit.length > 0 &&
    (!kits || kits.some(kit => kit.name === data.kit)) &&
    (data.runId === undefined || (typeof data.runId === "string" && /^[\w%-]{1,100}$/.test(data.runId)));
}

export function writeCup(data) {
  try {
    if (data) gameStorage().setItem("volley-cup", JSON.stringify(data));
    else gameStorage().removeItem("volley-cup");
  } catch {}
}

export function checkpoint(cup, kit) {
  const data = cupBoundary(cup, kit);
  writeCup(data);
  return data;
}

export function readCup(kits) {
  try {
    const data = JSON.parse(gameStorage().getItem("volley-cup"));
    if (validateCup(data, kits)) return data;
  } catch {}
  return null;
}
