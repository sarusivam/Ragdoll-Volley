import { Tutorial, lessons } from "./tutorial.js";
import { Game, T } from "./physics.js";
import { renderer } from "./art.js";
import { courtAudio } from "./audio.js";
import { cupPoster } from "./cup-art.js";
import { botController } from "./bot.js";
import { cups, rounds, homeKits, createCup, finishRound } from "./tournament.js";
import { roster, duo, appearance, appearancePickers, playerName, shopPanel, setupPanel, showVersus } from "./locker.js";
const versus = document.querySelector("#versus");
let introTimer;
let cup = createCup(0), cupKit = duo[0].kit;
const coach = document.querySelector("#coach");
const skip = document.querySelector("#skip-lesson");
const finish = document.querySelector("#finish-lesson");
const keycap = document.querySelector("#lesson-key");
let tutorial, lastLesson;
function updateLesson() {
  const {index, state} = tutorial;
  const done = state === "done";
  const success = state === "success";
  const prompt = tutorial.hitNow;
  const token = [index, state, prompt, tutorial.feedback].join("-");
  if (token === lastLesson) return;
  lastLesson = token;
  const [title, key, copy] = lessons[index] ?? ["Court ready!", "", "Run, dive and time your shots. Choose a match to get started."];
  const stage = index < 3 ? 1 : tutorial.diveDirection ? 2 : 3;
  coach.querySelectorAll("i").forEach((item,i) => item.classList.toggle("active", i < stage));
  document.querySelector("#lesson-stage").textContent = done ? "Tutorial complete" : "Lesson " + stage + " / 3";
  document.querySelector("#lesson-title").textContent = success ?
    ["Great run!", "Nice turn!", "Good jump!", "Right save!", "Left save!", "Power hit!", "Perfect timing!"][index] : tutorial.feedback || title;
  document.querySelector("#lesson-copy").textContent = state === "retry"
    ? tutorial.diveDirection ? "Try again. " + copy : tutorial.feedback === "Too early"
      ? "Release Space and wait for the green ring before tapping again."
      : "Tap Space as soon as the ring turns green. Try again!"
    : success ? "✓ " + ["Right", "Left", "Jump", "Right dive", "Left dive", "Power", "Timing"][index] + " mastered" : copy;
  const waiting = index >= 3 && !prompt;
  keycap.textContent = prompt ? key + "  ·  Now!" : waiting ? "Watch the ball" : key;
  keycap.hidden = done || success || state === "retry" || state === "attempt";
  keycap.classList.toggle("now", prompt);
  finish.hidden = !done;
  skip.hidden = done;
  if (done) {
    rememberTutorial();
    finish.focus();
  }
}
function rememberTutorial() {
  try { localStorage.setItem("volley-tutorial", "seen"); } catch {}
}
function leaveTutorial() {
  rememberTutorial();
  start("demo");
}
const sound = courtAudio();
const canvas = document.querySelector("canvas");
const courtNames = { beach: "Beach", moon: "Moon", city: "City" };
let selectedCourt = "beach";
try {
  const saved = localStorage.getItem("volley-court");
  if (Object.hasOwn(courtNames, saved)) selectedCourt = saved;
} catch {}
const courts = new Map();
function courtRenderer(id) {
  if (!courts.has(id)) courts.set(id, renderer(canvas, id));
  return courts.get(id);
}
let draw = courtRenderer(selectedCourt);
let mapOrigin, enterMatch;
let classicDifficulty = "normal";
function chooseMap(origin, next) {
  mapOrigin = origin;
  enterMatch = next;
  showPanel("maps");
}
function mapCards() {
  if (mapOrigin === "classic") {
    const picker = document.createElement("div");
    picker.className = "difficulty-picker";
    picker.setAttribute("role", "group");
    picker.setAttribute("aria-label", "Difficulty");
    picker.textContent = "Difficulty";
    for (const label of ["Easy", "Normal", "Hard"]) {
      const level = label.toLowerCase();
      const button = document.createElement("button");
      button.textContent = label;
      button.setAttribute("aria-pressed", String(level === classicDifficulty));
      button.onclick = () => {
        classicDifficulty = level;
        for (const choice of picker.querySelectorAll("button"))
          choice.setAttribute("aria-pressed", String(choice === button));
      };
      picker.append(button);
    }
    options.append(picker);
  }
  for (const [id, name] of Object.entries(courtNames)) {
    const card = document.createElement("button");
    card.className = "map-card map-" + id;
    const preview = document.createElement("canvas");
    preview.width = 720;
    preview.height = 288;
    preview.setAttribute("aria-hidden", "true");
    courtRenderer(id).preview(preview);
    const title = document.createElement("strong");
    title.textContent = name;
    card.append(preview, title);
    card.onclick = () => {
      selectedCourt = id;
      draw = courtRenderer(id);
      try { localStorage.setItem("volley-court", id); } catch {}
      enterMatch();
    };
    options.append(card);
  }
}
const home = document.querySelector("#home");
const menu = document.querySelector("#menu");
const dialog = document.querySelector("dialog");
const options = document.querySelector("#options");
let g, bots, panel, volume = 100;
try {
  const saved = localStorage.getItem("volley-volume");
  if (saved !== null && Number.isFinite(Number(saved)))
    volume = Math.min(100, Math.max(0, Number(saved)));
} catch {}
sound.setVolume(volume / 100);
const scores = [document.querySelector("#left-score"), document.querySelector("#right-score")];
const codes = [
  ["KeyA", "KeyD", "KeyW", "KeyS", "Space"],
  ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Period"],
];
const gameKeys = new Set(codes.flat());
const held = new Set(), pressed = new Set();
function clear() {
  held.clear();
  pressed.clear();
  sound.wind(0);
}
function start(mode, difficulty = "normal") {
  if (dialog.open) dialog.close();
  clear();
  clearTimeout(introTimer);
  versus.hidden = true;
  home.inert = false;
  const demo = mode === "demo";
  const kits = mode === "tournament" ? [appearance(duo[0], cupKit), cup.opponents[cup.wins]] :
    mode === "local" ? duo.map(p => appearance(p)) : demo ? [] : [appearance(duo[0])];
  g = new Game(demo ? undefined : sound.play, mode, kits);
  if (mode === "local") g.names = duo.map((_, i) => playerName(i));
  bots = [demo ? botController(0, difficulty) : null,
    demo || mode === "bot" || mode === "tournament" ? botController(1, difficulty) : null];
  home.hidden = !demo;
  tutorial = mode === "tutorial" ? new Tutorial(g) : null;
  lastLesson = null;
  coach.hidden = !tutorial;
  menu.hidden = demo || !!tutorial;
  document.body.classList.toggle("at-home", demo);
  document.body.classList.toggle("training", mode === "training" || !!tutorial);
  if (!demo && !tutorial) sound.unlock();
  document.activeElement?.blur();
}

function cupCards() {
  cups.forEach((name, tier) => {
    const card = document.createElement("button");
    card.className = "map-card cup-card";
    const title = document.createElement("strong");
    title.textContent = name + " Cup";
    const poster = cupPoster(tier);
    draw.cupPlayers(poster, tier, createCup(tier).opponents);
    card.append(poster, title);
    card.onclick = () => {
      if (cup.tier !== tier) cup = createCup(tier);
      showPanel("tournament");
    };
    options.append(card);
  });
}
function tournamentPanel() {
  const route = document.createElement("div");
  route.className = "cup-route";
  const portrait = (kit, caption, className) => {
    const card = document.createElement("figure");
    card.className = className;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 160;
    draw.portrait(canvas, kit);
    const text = document.createElement("figcaption");
    text.textContent = caption;
    card.append(canvas, text);
    return card;
  };
  const player = portrait(appearance(duo[0], cupKit), "You · " + cupKit.name, "entrant");
  if (cup.wins === 0 && cup.status === "ready") {
    const change = document.createElement("button");
    change.textContent = "Change kit";
    change.className = "kit-switch";
    const kits = roster();
    change.onclick = () => {
      cupKit = kits[(kits.indexOf(cupKit) + 1) % kits.length];
      draw.portrait(player.querySelector("canvas"), appearance(duo[0], cupKit));
      player.querySelector("figcaption").textContent = "You · " + cupKit.name;
    };
    player.append(change, appearancePickers(duo[0], () => draw.portrait(player.querySelector("canvas"), appearance(duo[0], cupKit)), "Your"));
  }
  route.append(player);
  cup.opponents.forEach((kit, i) => {
    const card = portrait(kit, kit.name, "rival stage-" + i);
    const stage = document.createElement("small");
    stage.textContent = (i < cup.wins ? "✓ " : "") + rounds[i];
    card.append(stage);
    if (cup.wins === i) card.classList.add("current");
    route.append(card);
  });
  const trophy = document.createElement("div");
  trophy.className = "cup-trophy";
  trophy.innerHTML = '<span aria-hidden="true">🏆</span><b>Cup</b>';
  route.append(trophy);
  options.append(route);
  const action = document.createElement("button");
  action.className = "primary cup-start";
  action.textContent = cup.status === "out" ? "Eliminated · Try again" :
    cup.status === "champion" ? "Cup won! · Play again" : "Start " + rounds[cup.wins].toLowerCase();
  action.onclick = () => {
    if (cup.status !== "ready") {
      cup = createCup(cup.tier);
      showPanel("tournament");
      return;
    }
    const maps = Object.keys(courtNames);
    draw = courtRenderer(maps[Math.floor(Math.random() * maps.length)]);
    cup.status = "playing";
    start("tournament", cup.difficulty);
  };
  options.append(action);
}

function showPanel(name) {
  panel = name;
  dialog.classList.toggle("shop", name === "shop");
  dialog.classList.toggle("map-panel", name === "maps" || name === "cups" || name === "solo");
  dialog.classList.toggle("solo-gallery", name === "solo");
  document.querySelector("#map-close").setAttribute("aria-label", "Close menu");
  dialog.classList.toggle("cup-gallery", name === "cups");
  dialog.classList.toggle("locker", name === "setup" || name === "shop");
  dialog.classList.toggle("tournament", name === "tournament");
  document.querySelector("#panel-title").textContent =
    { cups: "Tournament", maps: "Map", setup: "Match setup", shop: "Kit Shop", tournament: cups[cup.tier] + " Cup", solo: "1 Player", settings: "Settings" }[name];
  options.replaceChildren();
  if (name === "cups") cupCards();
  else if (name === "maps") mapCards();
  else if (name === "setup") setupPanel(options, draw, () => chooseMap("setup", () => {
    dialog.close();
    clear();
    showVersus(versus, draw);
    home.inert = true;
    introTimer = setTimeout(() => start("local"), 2700);
  }));
  else if (name === "shop") shopPanel(options, draw);
  else if (name === "tournament") tournamentPanel();
  else if (name === "settings") {
    const label = document.createElement("label");
    const caption = document.createElement("span");
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = 0;
    slider.max = 100;
    slider.value = volume;
    caption.textContent = "Sound volume · " + volume + "%";
    slider.oninput = () => {
      volume = Number(slider.value);
      caption.textContent = "Sound volume · " + volume + "%";
      sound.setVolume(volume / 100);
      try { localStorage.setItem("volley-volume", String(volume)); } catch {}
    };
    slider.onchange = () => { sound.unlock(); sound.play("net"); };
    label.append(caption, slider);
    options.append(label);
  } else {
    const choices = [
      ["Classic Match", "classic", () => chooseMap("classic", () => start("bot", classicDifficulty))],
      ["Training", "training", () => chooseMap("solo", () => start("training"))],
      ["Tournament", "tournament", () => {
        if (cup.status === "playing") cup = createCup(cup.tier);
        if (!cup.wins) cupKit = duo[0].kit;
        showPanel("cups");
      }],
    ];
    for (const [label, scene, select] of choices) {
      const button = document.createElement("button");
      button.className = "map-card solo-card";
      const title = document.createElement("strong");
      title.textContent = label;
      button.append(draw.soloPoster(scene, homeKits), title);
      button.onclick = select;
      options.append(button);
    }
  }
  if (!dialog.open) dialog.showModal();
  options.querySelector("button,input")?.focus();
}
function back() {
  if (panel === "maps") showPanel(mapOrigin === "classic" ? "solo" : mapOrigin);
  else if (panel === "tournament") showPanel("cups");
  else if (panel === "cups") showPanel("solo");
  else dialog.close();
}
document.querySelector("#map-close").onclick = () => dialog.close();
dialog.oncancel = e => { e.preventDefault(); back(); };
document.querySelector("#back").onclick = back;
document.querySelector("#solo").onclick = () => showPanel("solo");
document.querySelector("#settings").onclick = () => showPanel("settings");
document.querySelector("#shop").onclick = () => showPanel("shop");
document.querySelector("[data-mode=local]").onclick = () => showPanel("setup");
menu.onclick = () => start("demo");
document.querySelector("#tutorial").onclick = () => start("tutorial");
skip.onclick = finish.onclick = leaveTutorial;
let firstVisit = true;
try { firstVisit = localStorage.getItem("volley-tutorial") !== "seen"; } catch {}
start(firstVisit ? "tutorial" : "demo");
window.addEventListener("blur", clear);
window.addEventListener("pointerdown", sound.unlock);
window.addEventListener("keydown", (e) => {
  if (!versus.hidden) {
    e.preventDefault();
    if (e.code === "Escape") {
      clearTimeout(introTimer);
      versus.hidden = true;
      home.inert = false;
      showPanel("maps");
    }
    return;
  }
  if (tutorial && e.code === "Escape") {
    leaveTutorial();
    return;
  }
  if (tutorial && (tutorial.state === "done" || (document.activeElement === skip && e.code === "Space"))) return;
  if (e.code === "Escape" && home.hidden) {
    start("demo");
    return;
  }
  if (!home.hidden || !gameKeys.has(e.code))
    return;
  sound.unlock();
  e.preventDefault();
  if (!held.has(e.code) && !e.repeat) pressed.add(e.code);
  held.add(e.code);
});
window.addEventListener("keyup", (e) => {
  held.delete(e.code);
});
let prev = 0,
  acc = 0;
function frame(t) {
  acc += Math.min(t - prev, 50);
  prev = t;
  while (acc >= T.dt) {
    const input = codes.map(([l, r, j, d, p], i) => bots[i] ? bots[i](g) : ({
      move: Number(held.has(r)) - Number(held.has(l)),
      jump: pressed.has(j),
      dive: pressed.has(d),
      power: pressed.has(p),
    }));
    if (tutorial) tutorial.step(input[0]);
    else g.step(input);
    if (g.mode === "tournament" && g.phase === "finished") {
      finishRound(cup, g.server === 0);
      start("demo");
      showPanel("tournament");
    }
    pressed.clear();
    acc -= T.dt;
  }
  sound.wind(home.hidden && g.phase === "live" && document.hasFocus() ? g.ball.speed : 0);
  draw(g, tutorial);
  if (tutorial) updateLesson();
  scores.forEach((el, i) => {
    const value = String(g.score[i]);
    if (el.textContent !== value) el.textContent = value;
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
