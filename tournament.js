export const cups = ["City", "State", "Country", "International"];
export const rounds = ["Quarterfinal", "Semifinal", "Final"];
const difficulties = ["easy", "normal", "hard", "elite"];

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

export function createCup(tier) {
  return { tier, difficulty: difficulties[tier], opponents: rivals.slice(tier * 3, tier * 3 + 3),
    wins: 0, status: "ready" };
}
export function finishRound(cup, won) {
  if (cup.status !== "playing") return;
  if (won) cup.wins++;
  cup.status = !won ? "out" : cup.wins === rounds.length ? "champion" : "ready";
}
