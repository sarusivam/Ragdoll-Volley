import { T } from "./physics.js";

const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };

export function pointDisplay(age, reduced) {
  if (age < 0 || age >= T.pointDelayMs) return { reveal: 0, strike: false, accent: false };
  return {
    reveal: reduced ? Number(age < 1120) :
      smooth((age - 65) / 240) * smooth((T.pointDelayMs - 60 - age) / 320),
    strike: !reduced && age >= 25 && age < 100,
    accent: age < 820,
  };
}

export function createScoreboard(board) {
  const names = board.querySelectorAll(".score-name");
  const scores = board.querySelectorAll(".score-value");
  const status = board.querySelector(".score-status");
  board.addEventListener("contextmenu", event => event.preventDefault());
  let previousReveal = -1, previousStrike = false, previousGame;
  return game => {
    if (!game.competitive) return 0;
    let changed = previousGame !== game;
    for (const [i, numeral] of scores.entries()) {
      const name = game.names[i];
      const score = String(game.score[i]);
      if (names[i].textContent !== name || numeral.textContent !== score) {
        names[i].textContent = name;
        numeral.textContent = score;
        changed = true;
      }
    }
    if (changed) {
      const announcement = game.names.map((name, i) => name + " " + game.score[i]).join(", ");
      if (status.textContent !== announcement) status.textContent = announcement;
      previousGame = game;
    }
    const age = game.landing ? game.engine.timing.timestamp - game.landing.time : -1;
    const { reveal, strike, accent } = pointDisplay(age, game.prefs.motion);
    const scoring = accent ? String(game.server) : "";
    if (board.dataset.scoring !== scoring) board.dataset.scoring = scoring;
    if (previousStrike !== strike) {
      board.classList.toggle("strike", strike);
      previousStrike = strike;
    }
    if (previousReveal !== reveal) {
      board.style.setProperty("--reveal", reveal.toFixed(3));
      board.toggleAttribute("data-revealed", reveal > 0);
      previousReveal = reveal;
    }
    return reveal;
  };
}
