import { T } from "./physics.js";

const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };

export function pointDisplay(age, reduced, duration = T.pointDelayMs) {
  if (age < 0 || age >= duration) return { reveal: 0, strike: false, accent: false };
  return {
    reveal: reduced ? Number(age < 1120) :
      smooth((age - 65) / 200) * smooth((duration - 60 - age) / 240),
    strike: !reduced && age >= 25 && age < 100,
    accent: age < 820,
  };
}

export function createScoreboard(board) {
  const sides = [...board.querySelectorAll(".score-side")].map(side => ({
    name: side.querySelector(".score-name"),
    score: side.querySelector(".score-value"),
  }));
  const status = board.querySelector(".score-status");
  let previousReveal = -1;
  return game => {
    if (!game.competitive) return 0;
    for (const [i, side] of sides.entries()) {
      const name = game.names[i];
      const score = String(game.score[i]);
      if (side.name.textContent !== name) side.name.textContent = name;
      if (side.score.textContent !== score) side.score.textContent = score;
    }
    const announcement = game.names.map((name, i) => name + " " + game.score[i]).join(", ");
    if (status.textContent !== announcement) status.textContent = announcement;
    const age = game.landing ? game.engine.timing.timestamp - game.landing.time : -1;
    const { reveal, strike, accent } = pointDisplay(age, game.prefs.motion, game.pointDelay);
    const scoring = accent ? String(game.server) : "";
    if (board.dataset.scoring !== scoring) board.dataset.scoring = scoring;
    board.classList.toggle("strike", strike);
    if (previousReveal !== reveal) {
      board.style.setProperty("--reveal", reveal.toFixed(3));
      previousReveal = reveal;
    }
    return reveal;
  };
}
