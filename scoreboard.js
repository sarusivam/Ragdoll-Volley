import { T } from "./physics.js";

const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const teamColors = ["#ffc47f", "#a8def1"];
const isHexColor = color => typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color);

function luminance(hex) {
  const rgb = Number.parseInt(hex.slice(1), 16);
  const linear = byte => {
    const channel = byte / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  };
  return .2126 * linear(rgb >> 16) + .7152 * linear((rgb >> 8) & 255) + .0722 * linear(rgb & 255);
}

export function scorePalette(kit, side) {
  const paper = isHexColor(kit?.shirt) ? kit.shirt : isHexColor(kit?.trim) ? kit.trim : teamColors[side];
  const background = luminance(paper);
  const ink = (background + .05) / .05 >= 1.05 / (background + .05) ? "#000000" : "#ffffff";
  const trim = isHexColor(kit?.trim) ? luminance(kit.trim) : background;
  const trimContrast = (Math.max(background, trim) + .05) / (Math.min(background, trim) + .05);
  return { paper, ink, accent: trimContrast >= 2 ? kit.trim : ink };
}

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
  const sides = board.querySelectorAll(".score-side");
  const names = board.querySelectorAll(".score-name");
  const scores = board.querySelectorAll(".score-value");
  const status = board.querySelector(".score-status");
  board.addEventListener("contextmenu", event => event.preventDefault());
  let previousReveal = -1, previousStrike = false, previousGame;
  return game => {
    if (!game.competitive) return 0;
    let changed = previousGame !== game;
    if (changed) {
      for (const [side, panel] of sides.entries()) {
        const { paper, ink, accent } = scorePalette(game.kits?.[side], side);
        for (const element of [panel, names[side]]) {
          element.style.setProperty("--score-paper", paper);
          element.style.setProperty("--score-ink", ink);
          element.style.setProperty("--score-accent", accent);
        }
      }
    }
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
