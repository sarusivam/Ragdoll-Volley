import { gameStorage, previewId } from "./storage.js";
import { actions as controlActions, defaults as defaultBindings, isBindable, keyName, readBindings } from "./key-bindings.js";
import { advanceSeason, advanceSurvival, assignSeasonCourt, chaosModifiers, chaosTuning, parseSeason, randomCourt, seasonOpponents, seasonStage, seasonStandings, survivalOpponents } from "./phase3.js";
import { openRallyScores } from "./rally-scores.js";
import { createScoreboard } from "./scoreboard.js";
import { Clock } from "./flow.js";
import { createTouchControls, touchFrameFits, touchHelp, touchLayoutPreview } from "./touch-controls.js";
import { Tutorial, lessons, pickupTips } from "./tutorial.js";
import { Game, T } from "./physics.js";
import { renderer } from "./art.js";
import { courtAudio } from "./audio.js";
import { cupPoster } from "./cup-art.js";
import { botController, internationalRunSpeed } from "./bot.js";
import { afterQuickMatch, botRange, quickCoach } from "./quick-difficulty.js";
import { readCup, validateCup, cupBoundary, writeCup, cups, rounds, cupAwards, homeKits, createCup, finishRound } from "./tournament.js";
import { openCareer, applyResult, cupLockReason, newId } from "./career.js";
import { dailyId } from "./progression.js";
import { coinAmount, renderDaily, walletCounter } from "./rewards-ui.js";
import { renderAchievement, renderRecords, renderUnlocks } from "./records.js";
import { loadLocker, roster, duo, appearance, playerName, shopPanel, showVersus } from "./locker.js";
import { chooseOpponentJersey, dressOpponent, shopKits } from "./jerseys.js";
const versus = document.querySelector("#versus");
const $ = selector => document.querySelector(selector);
const clock = new Clock();
const touchDevice = matchMedia("(any-pointer: coarse)");
const touchRoot = $("#touch-controls");
const supportsTouch = () => touchDevice.matches;
function needsLandscape() {
  if (!supportsTouch()) return false;
  const insets = getComputedStyle(touchRoot);
  const px = side => parseFloat(insets[side]) || 0;
  const width = innerWidth - px("left") - px("right");
  const height = innerHeight - px("top") - px("bottom");
  return !touchFrameFits(width, height, g.mode === "local");
}
function keyboardMove(side) {
  const [left, right] = codes[side];
  return Number(held.has(right)) - Number(held.has(left));
}
const touch = createTouchControls(touchRoot, $("#court"));
function clearInputs() {
  clock.held.clear();
  clock.pressed.clear();
  touch.clear();
}
function resetClock(paused = false) {
  clock.reset(paused);
  touch.clear();
}
// Existing saves stored the joystick side, with Power on the opposite side.
let powerSide = read("touch-power-side", read("touch-stick") === "right" ? "left" : "right") === "left" ? "left" : "right";
const career = openCareer();
const released = new Set(["survival", "chaos", "season", "roof", "rain"]);
const preview = new URLSearchParams(location.search).get("prototype");
const available = id => released.has(id) || preview === id;
let survival, survivalBest = 0;
let season = parseSeason(read("season"));

loadLocker(career);
let savedCup = Object.hasOwn(career.data, "cup") ? career.data.cup : readCup(roster());
if (!validateCup(savedCup, roster())) savedCup = null;
let intro = 0, advanced = false;
function mirrorCup(saved) {
  if (saved && Object.hasOwn(career.data, "cup")) writeCup(career.data.cup);
}
function read(key, fallback) {
  try { return gameStorage().getItem("volley-" + key) ?? fallback; } catch { return fallback; }
}
function save(key, value) {
  try { gameStorage().setItem("volley-" + key, value); } catch {}
}
const opponentNames = ["Kai", "Sasha", "Milo", "Rae", "Zuri", "Luca"];
const botModes = new Set(["bot", "quick", "tournament", "survival", "chaos", "season"]);
let lastOpponentJersey = read("last-opponent-jersey");
const jerseyByName = name => shopKits.find(kit => kit.name === name);
function matchupJersey(humanKit, savedName) {
  const jersey = jerseyByName(savedName) ?? chooseOpponentJersey(humanKit, lastOpponentJersey);
  lastOpponentJersey = jersey.name;
  save("last-opponent-jersey", jersey.name);
  return jersey;
}
const endlessGoal = "Keep returning the ball until you miss.";
const rallyScores = openRallyScores();
let rallyBest = rallyScores.scores[0] ?? 0;
let rallyCountdown = 0;
const openingCountdown = 3000;
const prefs = {
  mute: read("mute") === "true",
  motion: read("motion", String(matchMedia("(prefers-reduced-motion: reduce)").matches)) === "true",
  shake: read("shake") !== "false",
};
function applySettings() {
  document.body.classList.toggle("reduced", prefs.motion);
  $("#mute").setAttribute("aria-pressed", String(prefs.mute));
  $("#mute").title = prefs.mute ? "Unmute" : "Mute";
  $("#mute").setAttribute("aria-label", $("#mute").title);
  sound.setVolume(prefs.mute ? 0 : volume / 100);
}
function action(label, fn, style = "") {
  const button = document.createElement("button");
  button.textContent = label;
  button.className = style;
  button.onclick = () => { if (button.isConnected && dialog.open) fn(); };
  options.append(button);
  return button;
}
let cup = createCup(0);
const coach = document.querySelector("#coach");
const skip = document.querySelector("#skip-lesson");
const keycap = document.querySelector("#lesson-key");
const firstActivation = document.querySelector("#first-activation");
let tutorial, lastLesson;
let waitingForFirstFocus = false;
const cueKeys = ["A", "D", "W", "S", "Space"];
function controlCue(key) {
  return keyName(bindings[cueKeys.indexOf(key)]);
}
function controlCopy(copy) {
  return copy.replace(/\b(Hold|Tap|tap|press|with|Release) (A|D|W|S|Space)\b/g,
    (_, verb, key) => verb + " " + controlCue(key));
}
function showKeys(keys, cue = "") {
  keycap.replaceChildren();
  for (const key of keys) {
    const cap = document.createElement("kbd");
    cap.textContent = controlCue(key);
    keycap.append(cap);
  }
  if (cue) {
    const note = document.createElement("span");
    note.textContent = cue;
    keycap.append(note);
  }
}
function updateLesson() {
  const {index, state} = tutorial;
  const isTouch = supportsTouch();
  const power = powerSide + " Power button";
  const success = state === "success";
  const prompt = tutorial.hitNow;
  if (tutorial.opening) {
    const opening = tutorial.opening;
    const token = opening.state === "done" ? "success" : opening.missed ? "miss" : "start";
    if (lastLesson === token) return;
    lastLesson = token;
    $("#lesson-stage").textContent = "First return";
    $("#lesson-title").textContent = token === "success" ? "Nice return!" : isTouch ? "Drag to move" : "Get under the ball";
    $("#lesson-copy").hidden = token === "success";
    if (isTouch) {
      $("#lesson-copy").textContent = opening.missed
        ? "Drag right, then center the stick when you reach the ring."
        : "Touch the court and drag right to the ring.";
    } else {
      $("#lesson-copy").textContent = opening.missed
        ? controlCopy("Tap D briefly, then stop inside the ring.")
        : "Move right to the ring. You hit the ball automatically.";
      showKeys(["A", "D"]);
    }
    coach.dataset.state = token;
    keycap.hidden = isTouch || token === "success";
    skip.hidden = false;
    skip.textContent = "Skip tutorial";
    return;
  }
  const token = [index, state, prompt, tutorial.feedback].join("-");
  if (token === lastLesson) return;
  lastLesson = token;
  const [title, key, copy] = lessons[index];
  coach.dataset.state = state;
  document.querySelector("#lesson-stage").textContent = "Lesson " + index + " of " + (lessons.length - 1);
  let heading = success ?
    ["Great run!", "Nice footwork!", "Good jump!", "Nice save!", "Great save!", "Strong hit!", "Good timing!"][index] : tutorial.feedback || (state === "retry" ? "Try again" : title);
  $("#lesson-copy").hidden = success;
  let instruction = controlCopy(state === "retry"
    ? tutorial.diveDirection ? copy : tutorial.feedback === "Too early"
      ? "Release Space and wait for the green ring before tapping again."
      : "Tap Space as soon as the ring turns green. Try again!"
    : copy);
  const waiting = index >= 3 && !prompt;
  if (isTouch && !success) {
    const direction = tutorial.diveDirection > 0 ? "right" : "left";
    const instructions = {
      2: "Touch the court and drag up to meet the high feed.",
      3: "When the ring turns green, drag right and let go.",
      4: "When the ring turns green, drag left and let go.",
      5: "Tap the " + power + " when the ring turns green.",
      6: "Tap the " + power + " as the ring turns green, before contact.",
    };
    if (state !== "retry") {
      heading = { 2: "Drag up to jump", 3: "Dive right", 4: "Dive left", 5: "Tap Power", 6: "Power before contact" }[index];
      instruction = instructions[index];
    } else {
      instruction = index === 2 ? "Drag up as the ball drops toward the ring."
        : tutorial.diveDirection ? "Drag " + direction + " and let go when the ring turns green."
        : "Wait for the green ring, then tap Power.";
    }
  }
  $("#lesson-title").textContent = heading;
  $("#lesson-copy").textContent = instruction;
  showKeys(isTouch ? [] : key ? key.split(" + ") : [], prompt ? "Now" : waiting && state !== "retry" ? "Wait for the ring" : "");
  keycap.hidden = success || state === "attempt" || (isTouch && !prompt && (!waiting || state === "retry"));
  keycap.classList.toggle("now", prompt);
  skip.hidden = false;
}
function rememberTutorial() {
  save("tutorial", "seen");
}
function openPowerUpGuide() {
  rememberTutorial();
  coach.hidden = true;
  menu.hidden = true;
  resetClock(true);
  syncTouchSurface();
  showPanel("power-ups");
}

function powerUpGuide() {
  const instruction = modeText("p", "You can collect power-ups by hitting the ball into them.", "pickup-instruction");
  const list = document.createElement("ul");
  list.className = "pickup-guide";
  for (const [type, name, description] of pickupTips) {
    const item = document.createElement("li");
    const copy = document.createElement("div");
    copy.append(modeText("h3", name), modeText("p", description));
    item.append(draw.icon(type, "pickup-guide-icon"), copy);
    list.append(item);
  }
  const footer = document.createElement("div");
  footer.className = "pickup-guide-footer";
  footer.append(modeText("span", "Quick Match · First to 5"));
  const next = action("Next", () => {
    start("quick", "easy", randomCourt(courtIds, lastQuickCourt));
    rallyCountdown = 0;
    updateServeHUD();
    syncTouchSurface();
  }, "primary");
  footer.append(next);
  options.append(instruction, list, footer);
}
function leaveTutorial() {
  rememberTutorial();
  start("demo");
}
const sound = courtAudio();
const playClaim = () => sound.play("coin");
const canvas = $("#court");
const serveCounter = $("#rally-countdown");
const serveNumeral = $("#rally-count");
const rallyStreakLabel = $("#rally-streak");
const rallyBestLabel = $("#rally-best");
const chaosWarning = $("#chaos-warning");
const courtNames = { beach: "Beach", moon: "Moon", city: "City" };
if (available("roof")) courtNames.roof = "Rooftop";
if (available("rain")) courtNames.rain = "Tropical Rain";
const courtIds = Object.keys(courtNames);
const lastCourt = read("court");
let lastQuickCourt = read("quick-court");
let selectedCourt = Object.hasOwn(courtNames, lastCourt) ? lastCourt : "beach";
const courts = new Map();
function courtRenderer(id) {
  if (!courts.has(id)) courts.set(id, renderer(canvas, id));
  return courts.get(id);
}
let draw = courtRenderer(selectedCourt);
let mapOrigin, enterMatch, mapChoice;
let classicDifficulty = read("difficulty");
if (!["easy", "normal", "hard"].includes(classicDifficulty)) classicDifficulty = "normal";
function chooseMap(origin, next, initial = selectedCourt) {
  mapOrigin = origin;
  mapChoice = initial;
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
        save("difficulty", level);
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
    card.setAttribute("aria-label", name);
    const preview = document.createElement("canvas");
    preview.width = 720;
    preview.height = 288;
    preview.setAttribute("aria-hidden", "true");
    courtRenderer(id).preview(preview);
    const title = document.createElement("strong");
    title.textContent = name;
    card.append(preview, title);
    card.setAttribute("aria-pressed", String(id === mapChoice));
    card.onclick = () => {
      for (const item of options.querySelectorAll(".map-card")) item.setAttribute("aria-pressed", String(card === item));
      mapChoice = id;
    };
    options.append(card);
  }
  action(mapOrigin === "survival" ? "Start run" : "Start match", () => {
    if (mapOrigin !== "results" || g.mode !== "quick") {
      selectedCourt = mapChoice;
      save("court", selectedCourt);
    }
    enterMatch(mapChoice);
  }, "primary start");
}
const home = document.querySelector("#home");
const menu = document.querySelector("#menu");
const homeWallet = walletCounter(career);
$("#mute").before(homeWallet.root);
const dialog = document.querySelector("dialog");
const options = document.querySelector("#options");
let g, bots, panel, activeAchievement, volume = 100;
try {
  const saved = gameStorage().getItem("volley-volume");
  if (saved !== null && Number.isFinite(Number(saved)))
    volume = Math.min(100, Math.max(0, Number(saved)));
} catch {}
applySettings();
const updateScoreboard = createScoreboard($(".scoreboard"));
let bindings = readBindings(read("key-bindings"));
let codes, gameKeys, pauseKey, bindingCapture;
const {held, pressed} = clock;
function syncBindings() {
  codes = [bindings.slice(0, 5), bindings.slice(5, 10)];
  gameKeys = new Set(codes.flat());
  pauseKey = bindings[10];
  clearInputs();
  lastLesson = undefined;
}
syncBindings();
function storeBindings(keys) {
  bindings = keys;
  syncBindings();
  save("key-bindings", JSON.stringify(bindings));
}
function refreshHero() {
  draw.hero($("#hero"), appearance(duo[0]));
  homeWallet.update();
}
function start(mode, difficulty = "normal", court = selectedCourt, versusIntro = false, replay = null, rematch = false) {
  sound.stop();
  if (clock.paused && mode !== "demo") sound.unlock();
  dialog.close();
  resetClock();
  sound.wind(0);
  document.body.classList.remove("paused");
  intro = versusIntro ? mode === "local" || mode === "tournament" ? 2700 : 2100 : 0;
  versus.hidden = true;
  const demo = mode === "demo", first = mode === "first";
  draw = courtRenderer(court);
  const humanKit = replay?.kits[0] ?? (mode === "tournament" ? cupKit() :
    mode === "season" ? seasonKit() : appearance(duo[0]));
  const rival = replay?.kits[1] ?? (mode === "tournament" ? cup.opponents[cup.wins] :
    mode === "survival" ? survivalOpponents[survival.beaten].kit :
    mode === "season" ? seasonOpponents[seasonStage(season).opponent].kit : homeKits[1]);
  const savedJersey = mode === "tournament" ? cup.opponentJersey :
    mode === "season" ? season.opponentJersey : undefined;
  let kits = replay?.kits ?? (mode === "local" ? duo.map(p => appearance(p)) : [humanKit, rival]);
  if (botModes.has(mode) && (!replay || rematch)) {
    kits = [humanKit, dressOpponent(rival, matchupJersey(humanKit, rematch ? undefined : savedJersey))];
  }
  g = new Game(demo ? undefined : sound.play, first ? "tutorial" : mode, kits, mode === "chaos" ? Math.floor(Math.random() * 2 ** 32) : 0);
  if (g.competitive) {
    g.resultId = mode === "tournament" ? cup.runId + ":" + cup.wins : mode === "season" ? season.id + ":" + season.scores.length : newId();
    if (["quick", "bot", "tournament"].includes(mode)) g.challengeId = dailyId();
  }
  g.names = replay?.names ?? [playerName(0), mode === "local" ? playerName(1) : ["tournament", "survival", "season"].includes(mode) ? kits[1].name : opponentNames[Math.floor(Math.random() * opponentNames.length)]];
  g.difficulty = difficulty;
  g.court = court;
  g.prefs = prefs;
  $("#rally-countdown").dataset.court = court;
  if (mode === "endless") rallyBest = rallyScores.scores[0] ?? 0;
  $("#chaos-warning").hidden = true;
  $("#rally-board").hidden = mode !== "endless";
  $("#practice-hud").hidden = !g.reflective;
  $("#free-play-label").hidden = !g.freePlay;
  rallyCountdown = demo || g.freePlay || g.mode === "tutorial" ? 0 : openingCountdown;
  updateServeHUD();
  g.roundName = mode === "tournament" ? rounds[cup.wins] : mode === "survival" ? "Opponent " + (survival.beaten + 1) + " of " + survivalOpponents.length : "";
  g.survivalRound = mode === "survival" ? survival.beaten : undefined;
  if (mode === "quick") {
    lastQuickCourt = court;
    save("quick-court", court);
    g.quickCoach = quickCoach(career.data.quickRating);
  }
  const range = mode === "quick" ? null : botRange(mode, difficulty);
  if (range) g.botCoach = quickCoach(readBotRatings()[mode + ":" + difficulty], range, mode === "survival");
  const international = mode === "tournament" ? kits[1].playStyle : undefined;
  if (international !== undefined) g.runMultipliers[1] = internationalRunSpeed[international];
  bots = [demo ? botController(0, difficulty) : null,
    demo || botModes.has(mode) ? botController(1, difficulty, { quick: g.quickCoach, coach: g.botCoach, international }) : null];
  home.hidden = !demo;
  if (demo) {
    refreshHero();
    const continueButton = $("#continue-cup");
    continueButton.hidden = !savedCup;
    if (savedCup) {
      continueButton.textContent = "Continue " + cups[savedCup.tier] + " Cup";
      continueButton.setAttribute("aria-label", continueButton.textContent + ", " + rounds[savedCup.wins]);
    }
  }
  tutorial = first || mode === "tutorial" ? new Tutorial(g, true, supportsTouch()) : null;
  waitingForFirstFocus = first && window.parent !== window && !supportsTouch() && !document.hasFocus();
  firstActivation.hidden = !waitingForFirstFocus;
  lastLesson = null;
  coach.hidden = !tutorial;
  skip.textContent = "Skip tutorial";
  keycap.classList.remove("now");
  menu.hidden = demo || Boolean(intro);
  document.body.classList.toggle("at-home", demo);
  document.body.classList.toggle("training", !g.competitive);
  document.activeElement?.blur();
  if (tutorial) updateLesson();
  if (intro) showVersus(versus, draw, g, [courtNames[court] + " Court", g.roundName].filter(Boolean).join(" · "), skipIntro, supportsTouch());
  updateScoreboard(g);
  touch.configure(mode === "local", powerSide, kits);
  syncTouchSurface();
  if (!demo && !waitingForFirstFocus && (needsLandscape() || document.hidden)) pause();
}
function quick() {
  if (!home.hidden) start("quick", "easy", randomCourt(courtIds, lastQuickCourt));
}
function skipIntro() {
  if (!intro || clock.paused) return;
  intro = 0;
  versus.hidden = true;
  menu.hidden = false;
  document.activeElement?.blur();
  resetClock();
  syncTouchSurface();
}
function restart(court = g.mode === "quick" ? randomCourt(courtIds, lastQuickCourt) : g.court) {
  start(g.mode, g.difficulty, court, false, g, g.phase === "finished");
}
function pause() {
  if (!home.hidden || clock.paused || g.phase === "finished") return;
  resetClock(true);
  sound.pause();
  document.body.classList.add("paused");
  syncTouchSurface();
  showPanel("pause");
}
function resume() {
  if (needsLandscape()) return;
  dialog.close();
  document.activeElement?.blur();
  document.body.classList.remove("paused");
  resetClock();
  sound.unlock();
  syncTouchSurface();
  if (intro) versus.querySelector("button")?.focus();
}
function pausePanel() {
  if (needsLandscape()) {
    const hint = document.createElement("p");
    hint.className = "rotate-hint";
    hint.textContent = "Turn your device sideways or enlarge the game frame. Play stays paused until the court and controls fit.";
    options.append(hint);
  } else action("Resume", resume, "primary");
  if (g.phase !== "won") action("Restart", restart);
  action("Controls", () => showPanel("controls"), "pause-controls");
  action("Settings", () => showPanel("settings"), "pause-settings");
  action("Home", () => {
    if (g.mode === "tournament" && g.phase !== "won") showPanel("abandon");
    else if (tutorial) leaveTutorial();
    else leaveMatchForHome();
  }, "pause-home secondary");
}
function updateServeHUD() {
  const counter = serveCounter;
  const numeral = Math.ceil(rallyCountdown / 1000 - .000001);
  const seconds = String(numeral);
  const cueChanged = counter.hidden || counter.dataset.step !== seconds;
  const hidden = !rallyCountdown || Boolean(intro);
  if (counter.hidden !== hidden) counter.hidden = hidden;
  if (!counter.hidden && cueChanged && !clock.paused && !document.hidden)
    sound.play("countdown", numeral);
  if (counter.dataset.step !== seconds) {
    counter.dataset.step = seconds;
    serveNumeral.textContent = numeral ? seconds : "";
  }
  if (!counter.hidden) {
    const elapsed = numeral * 1000 - rallyCountdown;
    const opacity = prefs.motion ? 1 : Math.max(0, Math.min(1, elapsed / 155, (1000 - elapsed) / 210));
    const displayOpacity = String(Number(opacity.toFixed(3)));
    if (counter.style.opacity !== displayOpacity) counter.style.opacity = displayOpacity;
  }
  if (g.mode === "endless") {
    if (rallyStreakLabel.textContent !== String(g.rally)) rallyStreakLabel.textContent = g.rally;
    if (rallyBestLabel.textContent !== String(rallyBest)) rallyBestLabel.textContent = rallyBest;
  }
}

function finishRally() {
  g.newRallyBest = rallyScores.record(g.rally);
  rallyBest = rallyScores.scores[0] ?? 0;
}

function renderRallyScores() {
  const section = document.createElement("section");
  section.className = "rally-high-scores";
  const heading = document.createElement("h3");
  heading.textContent = "Local High Scores";
  section.append(heading);
  const scores = rallyScores.scores;
  if (scores.length) {
    const list = document.createElement("ol");
    for (const score of scores) {
      const row = document.createElement("li");
      row.textContent = score + (score === 1 ? " return" : " returns");
      list.append(row);
    }
    section.append(list);
  } else {
    const empty = document.createElement("p");
    empty.textContent = "Land a return in a scored run to set your first score.";
    section.append(empty);
  }
  options.append(section);
}

function rallyMenu() {
  const description = document.createElement("p");
  description.className = "rally-description";
  description.textContent = endlessGoal + " Free Play drops a new ball after every landing.";
  options.append(description);
  action("Start Run", () => start("endless"), "primary");
  action("Free Play", () => start("training"));
  renderRallyScores();
}

function rallyResults() {
  const card = document.createElement("section");
  card.className = "rally-result";
  if (g.newRallyBest) {
    const award = document.createElement("strong");
    award.className = "rally-record";
    award.textContent = "New Personal Best";
    card.append(award);
  }
  const tally = document.createElement("dl");
  for (const [label, total] of [["Final Streak", g.rally], ["Personal Best", rallyBest]]) {
    const tile = document.createElement("div");
    const name = document.createElement("dt");
    name.textContent = label;
    const value = document.createElement("dd");
    value.textContent = total;
    tile.append(name, value);
    tally.append(tile);
  }
  card.append(tally);
  options.append(card);
  renderRallyScores();
  action("Retry", restart, "primary");
  action("Home", () => { start("demo"); $("#solo").focus(); }, "secondary");
}

function controls(local = g.mode === "local") {
  if (supportsTouch()) {
    const instructions = document.createElement("p");
    instructions.className = "touch-help";
    instructions.textContent = local ? "Start on your half. Use the Power button marked P1 or P2. " + touchHelp : touchHelp;
    options.append(instructions);
  }
  const reference = document.createElement("div");
  reference.className = "settings-controls control-reference";
  keyboardReference(reference);
  options.append(reference);
}
function bindingAction(index) {
  return index === 10 ? "Pause" : "Player " + (index < 5 ? 1 : 2) + " · " + controlActions[index % 5];
}
function cancelBinding(message = "") {
  if (!bindingCapture) return;
  const { button, idle, status } = bindingCapture;
  bindingCapture = null;
  button.removeAttribute("data-capturing");
  button.textContent = keyName(bindings[Number(button.dataset.binding)]);
  status.textContent = message || idle;
}
function captureKey(event) {
  const { button, status } = bindingCapture;
  if (event.code === "Tab") { cancelBinding(); return; }
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  if (event.repeat) return;
  if (event.code === "Escape") { cancelBinding("Binding unchanged."); return; }
  if (!isBindable(event.code)) {
    status.textContent = "Use a letter, number, arrow, Space, or punctuation key.";
    return;
  }
  const index = Number(button.dataset.binding);
  const usedBy = bindings.indexOf(event.code);
  if (usedBy !== -1 && usedBy !== index) {
    status.textContent = keyName(event.code) + " is already assigned to " + bindingAction(usedBy) + ".";
    return;
  }
  const keys = [...bindings];
  keys[index] = event.code;
  storeBindings(keys);
  button.setAttribute("aria-label", bindingAction(index) + ", " + keyName(event.code));
  cancelBinding(bindingAction(index) + " set to " + keyName(event.code) + ".");
}
function keyboardReference(container, editable = false) {
  const table = document.createElement("table");
  table.setAttribute("aria-label", "Keyboard bindings");
  table.innerHTML = `<thead><tr><th scope="col">Action</th><th scope="col">Player 1</th><th scope="col">Player 2</th></tr></thead><tbody></tbody>`;
  const footer = document.createElement("div");
  footer.className = "binding-footer";
  const status = document.createElement("p");
  const idle = "Choose a key to change it. Esc cancels.";
  function keyControl(index) {
    const key = document.createElement(editable ? "button" : "kbd");
    key.textContent = keyName(bindings[index]);
    if (editable) {
      key.className = "binding-key";
      key.dataset.binding = index;
      key.setAttribute("aria-label", bindingAction(index) + ", " + key.textContent);
      key.onclick = () => {
        if (bindingCapture?.button === key) return;
        cancelBinding();
        bindingCapture = { button: key, idle, status };
        key.dataset.capturing = "";
        key.textContent = "Press key";
        status.textContent = bindingAction(index) + " · Press a new key or Esc.";
      };
      key.onblur = () => { if (bindingCapture?.button === key) cancelBinding(); };
    }
    return key;
  }

  for (const [index, label] of controlActions.entries()) {
    const row = table.tBodies[0].insertRow();
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = label;
    row.append(heading);
    row.insertCell().append(keyControl(index));
    row.insertCell().append(keyControl(index + 5));
  }

  const pause = document.createElement("div");
  pause.className = "binding-pause";
  const note = document.createElement("span");
  note.textContent = "or Esc";
  pause.append("Pause", keyControl(10), note);
  footer.append(pause);
  if (editable) {
    const reset = document.createElement("button");
    reset.className = "binding-reset secondary";
    reset.textContent = "Reset defaults";
    reset.onclick = () => {
      cancelBinding();
      storeBindings([...defaultBindings]);
      for (const button of container.querySelectorAll("[data-binding]")) {
        const index = Number(button.dataset.binding);
        button.textContent = keyName(bindings[index]);
        button.setAttribute("aria-label", bindingAction(index) + ", " + button.textContent);
      }
      status.textContent = "Default keys restored.";
    };
    footer.append(reset);
  }
  status.className = "binding-status";
  status.textContent = editable ? idle : "Ball contact is automatic.";
  if (editable) status.setAttribute("role", "status");
  container.append(table, footer, status);
}

function settingsPanel() {
  const tabs = document.createElement("div");
  tabs.className = "settings-tabs";
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Settings categories");
  const sections = [];
  function group(title, className) {
    const button = document.createElement("button");
    const section = document.createElement("section");
    section.className = "settings-section " + className;
    section.id = "settings-section-" + title.toLowerCase().replaceAll(" ", "-");
    section.setAttribute("aria-label", title);
    section.hidden = sections.length > 0;
    button.textContent = title;
    button.setAttribute("aria-controls", section.id);
    button.setAttribute("aria-pressed", String(!section.hidden));
    button.onclick = () => {
      cancelBinding();
      for (const item of sections) {
        item.section.hidden = item.section !== section;
        item.button.setAttribute("aria-pressed", String(!item.section.hidden));
      }
    };
    sections.push({ button, section });
    tabs.append(button);
    options.append(section);
    return section;
  }
  options.append(tabs);

  function toggle(field, key, text) {
    const row = document.createElement("label");
    const check = document.createElement("input");
    const state = document.createElement("span");
    row.className = "settings-toggle";
    check.type = "checkbox";
    check.checked = prefs[key];
    state.className = "toggle-state";
    state.setAttribute("aria-hidden", "true");
    const updateState = () => { state.textContent = check.checked ? "On" : "Off"; };
    check.onchange = () => {
      prefs[key] = check.checked;
      save(key, check.checked);
      applySettings();
      updateState();
    };
    row.append(text, check, state);
    field.append(row);
    updateState();
  }

  const audio = group("Sound", "settings-sound");
  const level = document.createElement("div");
  const label = document.createElement("label");
  const percent = document.createElement("span");
  const slider = document.createElement("input");
  level.className = "settings-level";
  label.htmlFor = slider.id = "master-volume";
  label.textContent = "Volume";
  slider.type = "range";
  slider.min = 0;
  slider.max = 100;
  slider.value = volume;
  function showVolume() {
    percent.textContent = volume + "%";
    slider.setAttribute("aria-valuetext", percent.textContent);
  }
  slider.oninput = () => {
    volume = Number(slider.value);
    showVolume();
    applySettings();
    save("volume", volume);
  };
  slider.onchange = () => { if (!clock.paused) { sound.unlock(); sound.play("net"); } };
  showVolume();
  level.append(label, percent, slider);
  audio.append(level);
  toggle(audio, "mute", "Mute");

  const motion = group("Display", "settings-motion");
  toggle(motion, "motion", "Reduced motion");
  toggle(motion, "shake", "Screen shake");

  const bindings = group("Controls", "settings-controls");
  keyboardReference(bindings, true);
  if (supportsTouch()) {
    tabs.classList.add("has-touch-settings");
    const section = group("Touch Controls", "settings-touch");
    const help = document.createElement("p");
    help.className = "touch-help";
    help.textContent = "Choose a side for the solo Power button. " + touchHelp;
    const choices = document.createElement("div");
    choices.className = "touch-choices";
    const shirt = home.hidden ? g.kits[0]?.shirt : duo[0].kit.shirt;
    for (const side of ["left", "right"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.append(touchLayoutPreview(side, shirt), side === "left" ? "Power on left" : "Power on right");
      button.setAttribute("aria-pressed", String(powerSide === side));
      button.onclick = () => {
        clearInputs();
        powerSide = side;
        save("touch-power-side", side);
        touch.configure(g.mode === "local", powerSide, g.kits);
        lastLesson = null;
        if (tutorial) updateLesson();
        for (const choice of choices.children) choice.setAttribute("aria-pressed", String(choice === button));
      };
      choices.append(button);
    }
    section.append(choices, help);
  }
}
function leaveMatchForHome() {
  const finishedCupRound = g.mode === "tournament" && g.phase === "won";
  if (finishedCupRound && !g.resultProcessed) completeMatch();
  const continueRound = g.mode === "tournament" && Boolean(savedCup);
  start("demo");
  $(continueRound ? "#continue-cup" : "#quick").focus();
}

function cupKit() {
  return appearance(duo[0], roster().find(kit => kit.name === cup.kit) ?? duo[0].kit);
}

function playRound() {
  if (cup.status !== "ready") return;
  const continuing = savedCup && savedCup.tier === cup.tier && savedCup.runId === cup.runId;
  if (!continuing && !cup.fromCheckpoint && cupLockReason(career.data, cup.tier)) return;
  cup.runId ??= newId();
  const humanKit = cupKit();
  cup.opponentJersey = (jerseyByName(cup.opponentJersey) ?? chooseOpponentJersey(humanKit, lastOpponentJersey)).name;
  if (savedCup?.runId !== cup.runId || savedCup.opponentJersey !== cup.opponentJersey) {
    savedCup = cupBoundary(cup, humanKit);
    mirrorCup(career.commit({ ...career.data, cup: savedCup }));
  }
  cup.status = "playing";
  start("tournament", cup.difficulty, Object.keys(courtNames)[Math.floor(Math.random() * Object.keys(courtNames).length)], true);
}
function startSurvival(court = null) {
  survival = { beaten: 0, status: "ready", processed: [], court };
  showPanel("survival");
}

function playSurvival() {
  if (survival.status !== "ready") return;
  const opponent = survivalOpponents[survival.beaten];
  survival.status = "playing";
  start("survival", opponent.difficulty, survival.court, true);
}

function modeText(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function survivalPanel() {
  const best = Math.max(survivalBest, Number(read("survival-best")) || 0);
  const { beaten, court, status } = survival;
  const ready = status === "ready";
  const opponent = survivalOpponents[beaten];
  const preview = document.createElement("section");
  preview.className = "survival-preview";
  if (ready) {
    const portrait = document.createElement("canvas");
    portrait.width = portrait.height = 220;
    draw.portrait(portrait, opponent.kit, true, 1);
    preview.append(portrait);
  }
  const heading = document.createElement("div");
  if (ready) heading.append(modeText("p", "Opponent " + (beaten + 1) + " of " + survivalOpponents.length, "mode-label"));
  heading.append(modeText("h3", ready ? opponent.kit.name : status === "complete" ? "Run complete" : "Run ended"));
  const subtitle = ready
    ? opponent.difficulty[0].toUpperCase() + opponent.difficulty.slice(1) + (court ? " · " + courtNames[court] : "")
    : "Final score " + g.score.join("–");
  heading.append(modeText("p", subtitle));
  preview.append(heading);
  const scores = document.createElement("dl");
  scores.className = "survival-summary";
  for (const [label, value] of [["Opponents beaten", beaten], ["Best run", best]]) {
    const stat = document.createElement("div");
    stat.append(modeText("dt", label), modeText("dd", value));
    scores.append(stat);
  }
  options.append(preview, scores);
  if (ready && !court) {
    options.append(modeText("p", "First to three. One loss ends the run.", "mode-rules"));
    action("Choose Court", () => chooseMap("survival", id => {
      survival.court = id;
      playSurvival();
    }), "primary mode-primary");
  } else if (ready) action("Next Opponent", playSurvival, "primary mode-primary");
  else action("Retry", () => { startSurvival(court); playSurvival(); }, "primary mode-primary");
}

function seasonKit() {
  return appearance(duo[0], roster().find(kit => kit.name === season.kit) ?? duo[0].kit);
}

function newSeason() {
  season = { id: newId(), kit: duo[0].kit.name, scores: [], titles: season?.titles ?? 0 };
  save("season", JSON.stringify(season));
  showPanel("season");
}

function playSeason() {
  const saved = parseSeason(read("season"));
  if (saved && (saved.id !== season.id || saved.scores.length > season.scores.length)) {
    season = saved;
    showPanel("season");
    return;
  }
  if (saved?.scores.length === season.scores.length && courtIds.includes(saved.court)) season = saved;
  const stage = seasonStage(season);
  if (stage.opponent === undefined) { showPanel("season"); return; }
  const assigned = assignSeasonCourt(season, courtIds);
  const jersey = jerseyByName(season.opponentJersey) ?? chooseOpponentJersey(seasonKit(), lastOpponentJersey);
  if (assigned !== season || season.opponentJersey !== jersey.name) {
    season = { ...assigned, opponentJersey: jersey.name };
    save("season", JSON.stringify(season));
  }
  start("season", seasonOpponents[stage.opponent].difficulty, season.court, true);
}

function athletePreview(kit, size, side = 0, headshot = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.setAttribute("aria-hidden", "true");
  draw.portrait(canvas, kit, true, side, headshot);
  return canvas;
}

function seasonPanel() {
  const rules = modeText("p", "Win = 3 points. Ties use point difference, then seed order. Top two reach the final.", "mode-rules");
  if (!season) {
    options.append(modeText("h3", "Four league matches. One final."), rules);
    action("Start Season", newSeason, "primary mode-primary");
    return;
  }
  const stage = seasonStage(season);
  const kits = [seasonKit(), ...seasonOpponents.map((rival, index) => index === stage.opponent
    ? dressOpponent(rival.kit, jerseyByName(season.opponentJersey)) : rival.kit)];
  const names = [playerName(0), ...kits.slice(1).map(kit => kit.name)];
  const summary = document.createElement("section");
  summary.className = "season-summary";
  const portrait = document.createElement("canvas");
  portrait.width = portrait.height = 180;
  const champion = stage.label === "Season champion";
  if (champion) draw.celebrate(portrait, seasonKit(), cupAwards[2], 0);
  else if (stage.opponent === undefined) draw.portrait(portrait, kits[0], true);
  else draw.portrait(portrait, kits[stage.opponent + 1], true, 1);
  const info = document.createElement("div");
  const standings = seasonStandings(season.scores);
  const rank = standings.findIndex(row => row.seed === 0) + 1;
  const qualification = !season.scores.length ? "Qualification open" :
    season.scores.length < 4 ? "League rank " + rank + " of " + standings.length :
    stage.label === "Season ended" ? "Did not qualify" : "Qualified for the final";
  if (stage.opponent === undefined) info.append(modeText("h3", stage.label));
  else info.append(modeText("p", "Next Opponent", "season-kicker"),
    modeText("h3", names[stage.opponent + 1]), modeText("p", stage.label));
  info.append(modeText("p", qualification, "season-qualification"));
  if (season.court && courtNames[season.court]) info.append(modeText("p", "Court · " + courtNames[season.court]));
  if (g.mode === "season" && g.phase === "finished") info.append(modeText("p", "Last match · " + g.score.join("–")));
  if (season.titles) info.append(modeText("p", "Season titles · " + season.titles));
  summary.append(portrait, info);
  const table = document.createElement("table");
  table.className = "season-standings";
  table.setAttribute("aria-label", "League standings");
  const header = table.createTHead().insertRow();
  for (const [label, short] of [["Rank"], ["Athlete"], ["Played", "P"], ["Wins", "W"], ["Points", "Pts"], ["Diff."]]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    if (short) {
      cell.setAttribute("aria-label", label);
      const abbr = modeText("span", short, "season-column-short");
      abbr.setAttribute("aria-hidden", "true");
      cell.append(modeText("span", label, "season-column-label"), abbr);
    } else cell.textContent = label;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const [index, row] of standings.entries()) {
    const tr = body.insertRow();
    if (row.seed === 0) tr.className = "your-standing";
    tr.insertCell().textContent = index + 1;
    const name = document.createElement("th");
    name.scope = "row";
    const identity = document.createElement("span");
    identity.className = "season-identity";
    const label = modeText("span", names[row.seed]);
    if (row.seed === 0) label.append(modeText("span", "You", "season-you"));
    identity.append(athletePreview(kits[row.seed], 68, Number(row.seed > 0), true), label);
    name.append(identity);
    tr.append(name);
    for (const value of [row.played, row.wins, row.points, row.difference]) tr.insertCell().textContent = value;
  }
  options.append(summary, table, rules);
  if (stage.opponent !== undefined) {
    summary.append(action(season.court ? "Resume Match" : stage.label === "Championship Final" ? "Play Final" : "Play Match",
      playSeason, "primary mode-primary"));
  } else action("New Season", newSeason, "primary mode-primary");
}

function readBotRatings() {
  try {
    const ratings = JSON.parse(read("bot-ratings"));
    return ratings && typeof ratings === "object" && !Array.isArray(ratings) ? ratings : {};
  } catch { return {}; }
}

function recordBotRating() {
  if (!g.botCoach) return;
  const ratings = readBotRatings();
  const key = g.mode + ":" + g.difficulty;
  ratings[key] = afterQuickMatch(ratings[key], g.score, g.botCoach.returns, botRange(g.mode, g.difficulty));
  save("bot-ratings", JSON.stringify(ratings));
}

function completeMatch(now) {
  if (g.mode === "season") {
    g.resultProcessed = true;
    const saved = parseSeason(read("season"));
    if (saved && (saved.id !== season.id || saved.scores.length > season.scores.length)) season = saved;
    const next = advanceSeason(season, g.resultId, g.score);
    if (next !== season) {
      recordBotRating();
      season = next;
      save("season", JSON.stringify(season));
    }
    return;
  }
  if (g.mode === "chaos") {
    g.resultProcessed = true;
    recordBotRating();
    const key = g.server === 0 ? "chaos-wins" : "chaos-losses";
    save(key, (Number(read(key)) || 0) + 1);
    return;
  }
  if (g.mode === "survival") {
    g.resultProcessed = true;
    const next = advanceSurvival(survival, g.resultId, g.server === 0);
    if (next !== survival) recordBotRating();
    survival = next;
    survivalBest = Math.max(survivalBest, Number(read("survival-best")) || 0, survival.beaten);
    save("survival-best", survivalBest);
    return;
  }
  const current = career.data;
  g.resultProcessed = true;
  if (current.processed.includes(g.resultId)) return;
  const result = {
    id: g.resultId, mode: g.mode, difficulty: g.difficulty, winner: g.server,
    longest: g.stats.longest, sides: g.sideStats, champion: false,
    score: g.score, returns: g.quickCoach?.returns, challengeId: g.challengeId,
  };
  let boundary;
  if (g.mode === "tournament") {
    finishRound(cup, g.server === 0);
    cup.opponentJersey = null;
    boundary = savedCup = cupBoundary(cup, g.kits[0]);
    advanced = cup.status === "ready";
    result.champion = cup.status === "champion";
  }
  const update = applyResult(current, result, boundary, now);
  if (update.career !== current) {
    mirrorCup(career.commit(update.career));
    recordBotRating();
  }
  g.resultCoins = update.career.wallet.coins - current.wallet.coins;
  g.cupBonus = update.cupBonus ?? 0;
  g.resultUnlocks = update.unlocked;
  g.resultDaily = update.receipt?.[1];
}
function results() {
  const tournament = g.mode === "tournament";
  const champion = tournament && cup.status === "champion";
  const award = champion ? cupAwards[cup.tier] : null;
  dialog.classList.toggle("champion", champion);
  const finishCard = document.createElement("div");
  finishCard.className = "result-card";
  const winningSide = g.server;
  const winner = document.createElement("canvas");
  winner.setAttribute("aria-label", champion ? "Champion with trophy" : "Winning athlete");
  winner.width = 600;
  winner.height = 480;
  if (award) dialog.style.setProperty("--trophy-color", award.fill);
  draw.celebrate(winner, g.players[winningSide].kit, award, winningSide);

  const recap = document.createElement("div");
  recap.className = "result-recap";
  const headline = document.createElement("h3");
  headline.textContent = g.names[winningSide] + " wins!";
  const tally = document.createElement("div");
  tally.className = "result-tally";
  tally.setAttribute("aria-label", "Final score");
  for (const [side, name] of g.names.entries()) {
    const tile = document.createElement("div");
    tile.className = "result-score";
    if (side === winningSide) tile.classList.add("result-score-winner");
    const label = document.createElement("span");
    label.textContent = name;
    label.title = name;
    const score = document.createElement("b");
    score.textContent = g.score[side];
    if (g.mode === "quick") {
      const portrait = document.createElement("canvas");
      portrait.width = portrait.height = 100;
      portrait.setAttribute("aria-hidden", "true");
      draw.portrait(portrait, g.players[side].kit, true, side);
      tile.append(portrait);
    }
    tile.append(label, score);
    tally.append(tile);
  }

  const stats = document.createElement("dl");
  stats.className = "result-stats match-totals";
  const sideStat = key => g.mode === "local" ? g.sideStats.map(side => side[key]).join("-") : g.sideStats[0][key];
  for (const [label, value] of [
    ["Longest rally", g.stats.longest], ["Diving saves", sideStat("saves")], ["Power shot points", sideStat("powered")],
  ]) {
    const cell = document.createElement("div");
    const term = document.createElement("dt");
    const number = document.createElement("dd");
    term.textContent = label;
    number.textContent = value;
    cell.append(term, number);
    stats.append(cell);
  }
  recap.append(headline);
  if (award) {
    const trophy = document.createElement("p");
    trophy.className = "cup-trophy-reward";
    trophy.append(award.name + " Trophy");
    if (g.cupBonus) trophy.append(coinAmount("+" + g.cupBonus));
    recap.append(trophy);
  }
  recap.append(tally);
  if (!["local", "chaos"].includes(g.mode)) {
    const earned = document.createElement("div");
    const label = document.createElement("dt");
    label.textContent = "Coins earned";
    const number = document.createElement("dd");
    number.append(coinAmount("+" + (g.resultCoins ?? 0)));
    earned.append(label, number);
    stats.prepend(earned);
  }
  recap.append(stats);
  finishCard.append(winner, recap);
  const rewards = document.createElement("div");
  rewards.className = "result-rewards";
  if (career.sessionOnly) {
    const notice = document.createElement("p");
    notice.className = "result-note";
    notice.textContent = "Progress may be available for this session only.";
    rewards.append(notice);
  }
  if (g.resultDaily) rewards.append(modeText("p", g.resultDaily, "result-daily"));
  renderUnlocks(rewards, g.resultUnlocks, !g.presented, winningSide);
  if (rewards.childElementCount) recap.append(rewards);
  options.append(finishCard);
  if (!g.presented) sound.play(champion ? "champion" : "victory");
  g.presented = true;
  if (g.mode === "quick") finishCard.classList.add("quick-finish");
  if (g.mode === "chaos") {
    action("Chaos Rematch", restart, "primary");
    action("Normal Rules", () => start("bot", g.difficulty, g.court), "secondary");
  } else if (!tournament) {
    action("Rematch", restart, "primary");
    action(g.mode === "quick" ? "Change Court" : "Change court", () => chooseMap("results", court => restart(court), g.court), "result-court secondary");
  } else if (cup.status === "ready") {
    action("Next Round", () => { start("demo"); showPanel("continue-cup"); }, "primary");
  } else if (champion) {
    const tier = cup.tier + 1;
    if (tier < cups.length && !cupLockReason(career.data, tier)) {
      action(cups[tier] + " Cup", () => { start("demo"); openCup(tier); }, "primary");
    } else {
      action("Tournament selection", () => { start("demo"); showPanel("cups"); }, "primary");
    }
  } else {
    action("Retry cup", () => {
      cup = createCup(cup.tier);
      playRound();
    }, "primary");
    action("Tournament selection", () => { start("demo"); showPanel("cups"); });
  }
  action("Home", leaveMatchForHome, "secondary result-home");
}

function continueCup() {
  if (!savedCup) return;
  cup = createCup(savedCup.tier);
  cup.wins = savedCup.wins;
  cup.kit = savedCup.kit;
  cup.opponentJersey = savedCup.opponentJersey;
  cup.fromCheckpoint = true;
  cup.runId = savedCup.runId ?? ["legacy", savedCup.tier, savedCup.wins, encodeURIComponent(savedCup.kit)].join("-");
  showPanel("continue-cup");
}

function openCup(tier) {
  if (savedCup?.tier === tier) {
    continueCup();
    return;
  }
  if (cupLockReason(career.data, tier)) return;
  cup = createCup(tier);
  advanced = false;
  showPanel("tournament");
}

function cupLock(label) {
  const mark = document.createElement("span");
  mark.className = "cup-lock";
  mark.setAttribute("role", "img");
  mark.setAttribute("aria-label", label);
  return mark;
}

function cupCards() {
  const requirement = cupLockReason(career.data, 0);
  if (requirement && !savedCup) {
    const note = document.createElement("p");
    note.className = "cup-requirement";
    note.textContent = requirement + " to unlock City Cup.";
    options.append(note);
  }
  if (savedCup) action("Continue " + cups[savedCup.tier] + " Cup (" + rounds[savedCup.wins] + ")",
    continueCup, "primary start cup-continue");
  cups.forEach((name, tier) => {
    const card = document.createElement("button");
    card.className = "map-card cup-card";
    const title = document.createElement("strong");
    title.textContent = name + " Cup";
    const active = savedCup?.tier === tier;
    const locked = active ? "" : cupLockReason(career.data, tier);
    if (locked) {
      card.classList.add("locked");
      card.setAttribute("aria-disabled", "true");
      card.setAttribute("aria-description", locked);
      title.append(cupLock("Locked"));
    }
    card.dataset.tier = tier;
    const poster = cupPoster(tier);
    draw.cupPlayers(poster, tier, createCup(tier).opponents);
    card.append(poster, title);
    card.onclick = () => openCup(tier);
    options.append(card);
  });
}
function tournamentPanel(resuming) {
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
  route.style.setProperty("--round", cup.wins);
  const progress = document.createElement("div");
  progress.className = "cup-player-track";
  const player = portrait(cupKit(), playerName(0), "cup-player-token");
  progress.append(player);
  route.append(progress);
  cup.opponents.forEach((kit, i) => {
    const rival = i === cup.wins ? dressOpponent(kit, jerseyByName(cup.opponentJersey)) : kit;
    const card = portrait(rival, kit.name, "rival stage-" + i);
    const stage = document.createElement("small");
    stage.textContent = rounds[i];
    if (i < cup.wins) {
      card.classList.add("defeated");
      const mark = document.createElement("span");
      mark.className = "cup-win-mark";
      mark.textContent = "✓";
      mark.setAttribute("aria-label", "Defeated");
      card.append(mark);
    }
    if (i > cup.wins) {
      card.classList.add("locked");
      card.append(cupLock("Locked until the previous round is won"));
    }
    card.append(stage);
    if (kit.strength && i <= cup.wins) {
      const strength = document.createElement("span");
      strength.className = "rival-strength";
      strength.textContent = kit.strength;
      card.append(strength);
    }
    if (cup.wins === i) {
      card.classList.add("current");
      card.setAttribute("aria-current", "step");
    }
    route.append(card);
  });
  if (advanced) route.classList.add("advanced");
  advanced = false;
  options.append(route);
  action("Start " + rounds[cup.wins],
    () => savedCup && !resuming ? showPanel("replace-cup") : playRound(), "primary cup-start");
}

function soloPanel() {
  const choices = [
    ["Classic Match", "classic", "Race your opponent to 10 points.", "Choose court",
      () => chooseMap("classic", () => start("bot", classicDifficulty, selectedCourt, true))],
    ["Endless Rally", "endless", "Chase a high score or try Free Play.", "Play",
      () => showPanel("rally-menu")],
    ["Tournament", "tournament", "Beat three opponents to win the cup.", "Choose cup",
      () => showPanel("cups")],
  ];
  if (available("season")) choices.push(["Championship Season", "season", "Play the league and qualify for the final.", season && seasonStage(season).opponent !== undefined ? "Continue Season" : "Standings", () => showPanel("season")]);
  if (available("chaos")) choices.push(["Chaos Mode", "chaos", "One announced modifier each point. First to 10.", "Play", () => showPanel("chaos")]);
  if (available("survival")) choices.push(["Survival", "survival", "Beat four opponents in first-to-three matches.", "Play", () => startSurvival()]);
  const kits = [appearance(duo[0]), ...homeKits.slice(1)];
  for (const [title, scene, description, prompt, select] of choices) {
    const card = document.createElement("button");
    card.className = "solo-card solo-" + scene;
    card.dataset.solo = title;
    const name = document.createElement("strong");
    const copy = document.createElement("span");
    const next = document.createElement("span");
    name.textContent = title;
    copy.textContent = description;
    next.className = "solo-action";
    next.textContent = prompt;
    card.append(draw.soloPoster(scene, kits), name, copy, next);
    card.onclick = select;
    options.append(card);
  }
}

let dailyReset;
function showPanel(name, returnFocus) {
  cancelBinding();
  clearTimeout(dailyReset);
  for (const token of dialog.querySelectorAll(".flying-coin")) token.remove();
  panel = name;
  dialog.classList.remove("champion");
  dialog.dataset.panel = name;
  const homePanel = name === "settings" && !clock.paused || name === "shop";
  $("#back").textContent = homePanel ? "Close" : "Back";
  $("#back").setAttribute("aria-label", $("#back").textContent);
  $("#back").hidden = ["pause","results","rally-results","power-ups"].includes(name);
  dialog.classList.toggle("shop", name === "shop");
  dialog.classList.toggle("map-panel", name === "maps" || name === "cups" || name === "solo");
  dialog.classList.toggle("solo-gallery", name === "solo");
  dialog.classList.toggle("cup-gallery", name === "cups");
  dialog.classList.toggle("locker", name === "shop");
  dialog.classList.toggle("tournament", ["tournament", "continue-cup"].includes(name));
  document.querySelector("#panel-title").textContent =
    { pause: needsLandscape() ? "Rotate to play" : "Paused", "power-ups": "Power-ups", survival: "Survival", chaos: "Chaos Mode", season: "Championship Season", "rally-menu": "Endless Rally", "rally-results": "Endless Rally", controls: "Controls", "local-controls": "2 Player controls", abandon: "Leave this cup match?", "replace-cup": "Start a new cup?",
      "continue-cup": "Continue " + cups[cup.tier] + " Cup",
      results: g.mode !== "tournament" ? g.mode === "quick" ? "Quick Match" : "Match complete" : cups[cup.tier] + " Cup · " +
        (cup.status === "champion" ? "Champion!" : g.roundName + (cup.status === "out" ? " · Eliminated" : " complete")),
      cups: "Tournament", maps: "Choose court", shop: "Kit Shop", tournament: cups[cup.tier] + " Cup", solo: "1 Player", tutorial: "Tutorial", settings: "Settings", records: "Progression", achievement: "Achievements", daily: "Daily Challenge" }[name];
  options.replaceChildren();
  if (name === "cups") cupCards();
  else if (name === "maps") mapCards();
  else if (name === "shop") shopPanel(options, draw, 0, homeWallet.update);
  else if (name === "pause") pausePanel();
  else if (name === "local-controls") {
    controls(true);
    action("Choose court", () => {
      save("local-keyboard-guide", "seen");
      chooseLocalCourt();
    }, "primary");
  }
  else if (name === "results") results();
  else if (name === "power-ups") powerUpGuide();
  else if (name === "survival") survivalPanel();
  else if (name === "season") seasonPanel();
  else if (name === "chaos") {
    const rules = document.createElement("p");
    rules.textContent = "First to 10 · " + (Number(read("chaos-wins")) || 0) + " wins · " + (Number(read("chaos-losses")) || 0) + " losses";
    options.append(rules);
    const grid = document.createElement("div");
    grid.className = "chaos-grid";
    for (const modifier of chaosModifiers) {
      const card = document.createElement("section");
      const name = document.createElement("h3");
      const effect = document.createElement("p");
      const duration = document.createElement("small");
      name.append(draw.icon(modifier.icon, "chaos-icon"), modifier.name);
      effect.textContent = modifier.description;
      duration.textContent = modifier.duration;
      card.append(name, effect, duration);
      grid.append(card);
    }
    options.append(grid);
    action("Choose Court", () => chooseMap("chaos", court => start("chaos", classicDifficulty, court)), "primary mode-primary");
  }
  else if (name === "rally-results") rallyResults();
  else if (name === "rally-menu") rallyMenu();
  else if (name === "controls") controls();
  else if (name === "abandon") {
    const note = document.createElement("p");
    note.className = "confirm-note";
    note.textContent = "This match will restart when you continue the cup. Completed rounds stay saved.";
    options.append(note);
    action("Keep playing", resume, "primary");
    action("Leave match", () => { start("demo"); $("#solo").focus(); }, "secondary");
  }
  else if (name === "replace-cup") {
    const note = document.createElement("p");
    note.className = "confirm-note";
    note.textContent = "Starting a new cup will replace your " + cups[savedCup.tier] + " Cup checkpoint.";
    options.append(note);
    action("Back to bracket", () => showPanel("tournament", ".cup-start"), "primary");
    action("Replace and start", playRound, "secondary");
  }
  else if (name === "tournament" || name === "continue-cup") tournamentPanel(name === "continue-cup");
  else if (["records", "achievement", "daily"].includes(name)) {
    const wallet = walletCounter(career);
    options.append(wallet.root);
    if (name === "records") {
      renderRecords(options, career, wallet, [playerName(0), playerName(1)], id => {
        activeAchievement = id;
        showPanel("achievement", "#achievement-name");
      }, () => showPanel("daily"), prefs.motion, playClaim);
    } else if (name === "achievement") {
      renderAchievement(options, career, activeAchievement, wallet, prefs.motion, playClaim);
    } else {
      renderDaily(options, career, wallet, prefs.motion, quick, playClaim);
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      dailyReset = setTimeout(() => {
        if (dialog.open && panel === "daily") showPanel("daily");
      }, Math.max(1, midnight - Date.now()));
    }
  }
  else if (name === "settings") settingsPanel();
  else if (name === "solo") soloPanel();
  if (!dialog.open) dialog.showModal();
  const target = returnFocus ? options.querySelector(returnFocus) : null;
  (target || options.querySelector("button,input") || $("#back")).focus({preventScroll:true});
  dialog.scrollTop = 0;
}
function back() {
  if (["results", "rally-results", "pause", "power-ups"].includes(panel)) return;
  if (clock.paused) {
    const target = { settings: ".pause-settings", controls: ".pause-controls", abandon: ".pause-home" }[panel];
    showPanel("pause", target);
    return;
  }
  if (panel === "maps") {
    const source = {
      classic: ["solo", ".solo-classic"],
      chaos: ["chaos", ".mode-primary"], survival: ["survival", ".mode-primary"],
      local: [null, "[data-mode=local]"], results: ["results", ".result-court"],
    }[mapOrigin];
    if (source[0]) showPanel(...source);
    else { dialog.close(); $(source[1]).focus(); }
  } else if (["chaos", "survival", "season"].includes(panel)) {
    if (g.phase === "finished") start("demo");
    const titles = { chaos: "Chaos Mode", survival: "Survival", season: "Championship Season" };
    showPanel("solo", '[data-solo="' + titles[panel] + '"]');
  } else if (panel === "rally-menu") {
    showPanel("solo", ".solo-endless");
  } else if (panel === "daily") {
    showPanel("records", ".daily-link");
  } else if (panel === "achievement") {
    showPanel("records", '[data-achievement="' + activeAchievement + '"]');
  } else if (panel === "replace-cup") showPanel("tournament", ".cup-start");
  else if (panel === "tournament") showPanel("cups", ".cup-card[data-tier=\"" + cup.tier + "\"]");
  else if (panel === "continue-cup") showPanel("cups", ".cup-continue");
  else if (panel === "cups") showPanel("solo", ".solo-tournament");
  else dialog.close();
}
dialog.oncancel = e => { e.preventDefault(); back(); };
$("#back").onclick = back;
$("#solo").onclick = () => showPanel("solo");
$("#settings").onclick = () => showPanel("settings");
$("#records").onclick = () => showPanel("records");
$("#shop").onclick = () => showPanel("shop");
$("#quick").onclick = quick;
$("#continue-cup").onclick = continueCup;
$("#mute").onclick = () => {
  prefs.mute = !prefs.mute;
  save("mute", prefs.mute);
  applySettings();
};
function chooseLocalCourt() {
  chooseMap("local", () => start("local", "normal", selectedCourt, true));
}
$("[data-mode=local]").onclick = () => {
  if (!matchMedia("(any-pointer: fine)").matches || read("local-keyboard-guide") === "seen") chooseLocalCourt();
  else showPanel("local-controls", ".primary");
};
$("#practice-retry").onclick = () => {
  if (!clock.paused && g.reflective && g.phase === "live") restart();
};
menu.onclick = pause;
$("#tutorial").onclick = () => start("tutorial");
skip.onclick = leaveTutorial;

function canShowPointerControls() {
  return home.hidden && g.phase !== "finished" && !intro && !clock.paused && !needsLandscape();
}
function syncTouchSurface() {
  const touchDevicePresent = supportsTouch();
  const visible = touchDevicePresent && canShowPointerControls();
  document.body.classList.toggle("touch-match", touchDevicePresent && home.hidden && !needsLandscape());
  document.body.classList.toggle("touch-device", touchDevicePresent);
  touch.show(visible, visible && !rallyCountdown);
}
function updateTouchViewport() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const {offsetLeft, offsetTop, width, height} = viewport;
  const style = document.documentElement.style;
  style.setProperty("--view-t", offsetTop + "px");
  style.setProperty("--view-l", offsetLeft + "px");
  style.setProperty("--view-r", Math.max(0, innerWidth - width - offsetLeft) + "px");
  style.setProperty("--view-b", Math.max(0, innerHeight - height - offsetTop) + "px");
}
function resizeTouchSurface() {
  if (!supportsTouch() && !document.body.classList.contains("touch-device")) return;
  updateTouchViewport();
  clearInputs();
  syncTouchSurface();
  if (!home.hidden || g.phase === "finished") return;
  if (needsLandscape()) pause();
  if (clock.paused && dialog.open && panel === "pause" &&
    ($("#panel-title").textContent === "Rotate to play") !== needsLandscape()) showPanel("pause");
}
window.addEventListener("resize", resizeTouchSurface);
window.visualViewport?.addEventListener("resize", resizeTouchSurface);
window.visualViewport?.addEventListener("scroll", resizeTouchSurface);
touchDevice.addEventListener("change", resizeTouchSurface);
screen.orientation?.addEventListener("change", resizeTouchSurface);

if (supportsTouch()) updateTouchViewport();
start(previewId !== null || read("tutorial") === "seen" ? "demo" : "first");
function activateFirstFeed() {
  if (!waitingForFirstFocus) return;
  waitingForFirstFocus = false;
  firstActivation.hidden = true;
}
firstActivation.onclick = activateFirstFeed;
canvas.addEventListener("pointerdown", activateFirstFeed);
window.addEventListener("blur", () => { if (!waitingForFirstFocus) pause(); });
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) pause(); });
window.addEventListener("pagehide", () => { pause(); mirrorCup(career.flush()); });
document.addEventListener("visibilitychange", () => { if (document.hidden && !waitingForFirstFocus) pause(); });
function unlockPointerAudio(event) {
  // Mouse activation arrives on press. Touch and pen activate on release.
  if (!clock.paused && (event.pointerType === "mouse") === (event.type === "pointerdown"))
    sound.unlock();
}
window.addEventListener("pointerdown", unlockPointerAudio);
window.addEventListener("pointerup", unlockPointerAudio);
document.addEventListener("click", e => {
  if (e.target.closest("button")) sound.play(e.target.closest("#back") ? "back" : "select");
});
dialog.addEventListener("close", () => {
  cancelBinding();
  if (!home.hidden) refreshHero();
});
document.addEventListener("pointerover", e => {
  if (e.target.matches("button") && !clock.paused) sound.play("hover");
});
window.addEventListener("keydown", e => {
  if (dialog.open && bindingCapture) { captureKey(e); return; }
  if (!clock.paused) sound.unlock();
  if (e.repeat && ["Enter","Space"].includes(e.code) && e.target.matches("button")) {
    e.preventDefault();
    return;
  }
  if (dialog.open || !home.hidden || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.code === "Escape" || e.code === pauseKey) {
    // Let browsers handle their native fullscreen exit. The fullscreenchange
    // listener opens Pause if the browser consumes Escape before page input.
    if (e.code !== "Escape" || !document.fullscreenElement) e.preventDefault();
    if (!e.repeat) pause();
    return;
  }
  if (intro) {
    const skipKey = e.code === "Enter" || (e.code === "Space" && versus.contains(e.target));
    if (skipKey && !e.repeat) skipIntro();
    if (gameKeys.has(e.code) || e.code === "Enter") e.preventDefault();
    return;
  }
  if (e.target.matches("button") && ["Enter","Space"].includes(e.code)) return;
  if (!gameKeys.has(e.code)) return;
  e.preventDefault();
  if (e.repeat || held.has(e.code)) return;
  if (waitingForFirstFocus) {
    const [left, right] = codes[0];
    if (e.code !== left && e.code !== right) return;
    activateFirstFeed();
  }
  pressed.add(e.code);
  held.add(e.code);
});
window.addEventListener("keyup", e => held.delete(e.code));
function simulate() {
  if (waitingForFirstFocus) return;
  if (intro) {
    if (intro <= T.dt) skipIntro();
    else intro -= T.dt;
    return;
  }
  if (rallyCountdown > 0) {
    rallyCountdown = rallyCountdown <= T.dt + .001 ? 0 : rallyCountdown - T.dt;
    if (!rallyCountdown) {
      clearInputs();
      syncTouchSurface();
      if (g.phase === "serve") g.timer = T.dt;
    }
    return;
  }
  const input = codes.map(([, , j, d, p], i) => {
    if (bots[i]) return bots[i](g);
    const gesture = touch.read(i);
    return {
      move: gesture.move || keyboardMove(i),
      jump: gesture.jump || pressed.has(j),
      jumpHeld: gesture.jumpHeld,
      dive: gesture.dive || pressed.has(d),
      diveDirection: gesture.diveDirection,
      power: gesture.power || pressed.has(p),
    };
  });
  const before = g.phase;
  const wasLive = before === "live";
  if (tutorial) {
    tutorial.step(input[0]);
    if (tutorial.state === "done") {
      openPowerUpGuide();
      return;
    }
  } else g.step(input);
  if ((g.competitive || g.mode === "endless") && before === "serve" && g.phase === "live" &&
      g.score[0] === 0 && g.score[1] === 0) sound.play("matchStart");
  if (wasLive && ["point", "won"].includes(g.phase)) {
    (g.quickCoach ?? g.botCoach)?.point(g.score, g.server, g.rallyReturns[0]);
  }
  if (g.phase === "won" && g.competitive && !g.resultProcessed) completeMatch();
  if (g.mode === "endless" && g.newRallyBest === undefined && g.phase === "won") finishRally();
  if (g.phase === "finished") presentResult();
}
function presentResult() {
  mirrorCup(career.flush());
  resetClock();
  syncTouchSurface();
  menu.hidden = true;
  sound.wind(0);
  $("#chaos-warning").hidden = true;
  $("#rally-board").hidden = true;
  $("#practice-hud").hidden = true;
  showPanel(g.mode === "endless" ? "rally-results" : ["survival", "season"].includes(g.mode) ? g.mode : "results");
}
function frame(t) {
  if (!clock.paused && g.phase !== "finished") {
    clock.advance(t, simulate);
    if (!intro) {
      updateServeHUD();
      if (g.mode === "chaos") {
        const warning = chaosWarning;
        const modifier = chaosModifiers[g.modifier];
        const magnet = g.phase === "live" && g.modifier === 0 && g.chaosElapsed <= chaosTuning.magnetMs;
        if (warning.hidden === Boolean(modifier)) warning.hidden = !modifier;
        warning.classList.toggle("announcing", g.phase === "serve");
        if (modifier) {
          if (warning.dataset.modifier !== modifier.icon) {
            warning.dataset.modifier = modifier.icon;
            warning.replaceChildren(draw.icon(modifier.icon, "chaos-icon"), document.createElement("span"));
          }
          const label = warning.lastElementChild;
          const text = modifier.name + (magnet ? " · " + (g.ball.position.x < 600 ? "P1" : "P2") : "");
          if (label.textContent !== text) label.textContent = text;
        }
      }
      const onCourt = !clock.paused && home.hidden;
      sound.wind(onCourt && g.phase === "live" ? g.ball.speed : 0, onCourt && g.court === "rain");
      const reveal = updateScoreboard(g);
      draw(g, tutorial, reveal, true);
      if (tutorial && !coach.hidden) updateLesson();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (import.meta.env.DEV && previewId !== null) {
  void import("./qa/scenarios.js").then(({ scenarios }) => {
    const fixture = scenarios.get(previewId);
    if (!fixture) {
      location.replace("/qa/");
      return;
    }
    document.title = fixture.title + " · Ragdoll Volley QA";
    duo[0].name = "Alexandra Sandberg";
    duo[1].name = "Jordan Tide";
    rememberTutorial();
    if (fixture.mode === "season" || fixture.panel === "season") {
      season = { id: "a".repeat(32), kit: duo[0].kit.name, titles: 0, court: "city",
        scores: fixture.prior ?? [[10, 7], [8, 10]] };
      save("season", JSON.stringify(season));
    }
    if (fixture.panel) {
      if (fixture.panel === "records") {
        const data = career.data;
        career.commit({ ...data, unlocked: ["firstSave", "firstWin"],
          wallet: { ...data.wallet, coins: 68, claims: ["achievement:firstWin"] } });
      }
      showPanel(fixture.panel);
      return;
    }
    const { mode, score, tier, round, busy, streak } = fixture;
    let difficulty = "normal";
    if (mode === "quick") difficulty = "easy";
    if (mode === "tournament") {
      cup = createCup(tier);
      cup.status = "playing";
      cup.wins = round;
      cup.runId = "qa-cup-" + tier;
      difficulty = cup.difficulty;
      const solo = { "bot:normal": { wins: 1, losses: 0, longest: 4, saves: 0, powered: 0, cups: 0 } };
      for (let earlier = 0; earlier < tier; earlier++) {
        solo["tournament:" + createCup(earlier).difficulty] = { ...solo["bot:normal"], cups: 1 };
      }
      career.commit({ ...career.data, solo });
    } else if (mode === "survival") {
      survival = { beaten: round, status: "playing", processed: [], court: "moon" };
      difficulty = survivalOpponents[round].difficulty;
    } else if (mode === "season") difficulty = seasonOpponents[seasonStage(season).opponent].difficulty;
    if (mode === "endless") {
      rallyScores.record(19);
      rallyScores.record(13);
    }
    start(mode, difficulty, mode === "survival" ? "moon" : "city");
    if (["quick", "bot", "chaos"].includes(mode)) g.names[1] = "Kai Navarro";
    rallyCountdown = 0;
    updateServeHUD();
    if (mode === "training") {
      draw(g, tutorial, 0);
      pause();
      return;
    }
    if (mode === "tutorial") {
      tutorial.opening = null;
      tutorial.index = lessons.length;
      tutorial.state = "done";
      g.phase = "finished";
      draw(g, tutorial, 0);
      openPowerUpGuide();
      return;
    }
    g.phase = "finished";
    if (mode === "endless") {
      g.rally = streak;
      finishRally();
    } else {
      g.score = [...score];
      g.server = Number(score[1] > score[0]);
      g.stats.longest = busy ? 13 : 7;
      g.sideStats = busy ? [{ saves: 5, powered: 2 }, { saves: 2, powered: 1 }] :
        [{ saves: 0, powered: 0 }, { saves: 1, powered: 0 }];
      g.challengeId = busy ? "daily:2026-12-09" : null;
      completeMatch(new Date(2026, 11, 9));
    }
    updateScoreboard(g);
    draw(g, tutorial, 0);
    presentResult();
  });
}
