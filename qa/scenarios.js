import { cups } from "../tournament.js";

export const groups = [
  ["Quick Match and Classic", [
    ["quick-win", "Quick Match win", { mode: "quick", score: [5, 3] }],
    ["quick-loss", "Quick Match loss", { mode: "quick", score: [2, 5] }],
    ["quick-busy", "Quick Match with coins, daily progress and unlocks", { mode: "quick", score: [5, 4], busy: true }],
    ["classic-win", "Classic win", { mode: "bot", score: [10, 7] }],
    ["classic-loss", "Classic loss", { mode: "bot", score: [6, 10] }],
  ]],
  ["Local 2 Player", [
    ["local-p1", "Player 1 wins", { mode: "local", score: [10, 8] }],
    ["local-p2", "Player 2 wins", { mode: "local", score: [8, 10] }],
  ]],
  ...cups.map((name, tier) => [name + " Cup", [
    [name.toLowerCase() + "-round", "Round win", { mode: "tournament", tier, round: 0, score: [10, 6] }],
    [name.toLowerCase() + "-out", "Elimination", { mode: "tournament", tier, round: 1, score: [7, 10] }],
    [name.toLowerCase() + "-title", "Championship", { mode: "tournament", tier, round: 2, score: [10, 8] }],
  ]]),
  ["Survival, Chaos and Endless Rally", [
    ["survival-next", "Survival advance", { mode: "survival", round: 0, score: [3, 1] }],
    ["survival-loss", "Survival loss", { mode: "survival", round: 1, score: [2, 3] }],
    ["survival-complete", "Survival run complete", { mode: "survival", round: 3, score: [3, 2] }],
    ["chaos-win", "Chaos win", { mode: "chaos", score: [10, 6] }],
    ["chaos-loss", "Chaos loss", { mode: "chaos", score: [7, 10] }],
    ["endless-standard", "Endless Rally result", { mode: "endless", streak: 12 }],
    ["endless-best", "Endless Rally new personal best", { mode: "endless", streak: 27 }],
  ]],
  ["Championship Season", [
    ["season-next", "Next opponent and standings", { panel: "season" }],
    ["season-qualified", "Qualified for the final", { mode: "season", prior: [[10, 6], [10, 7], [10, 5]], score: [10, 8] }],
    ["season-out", "Did not qualify", { mode: "season", prior: [[4, 10], [5, 10], [3, 10]], score: [7, 10] }],
    ["season-final-loss", "Final lost", { mode: "season", prior: [[10, 6], [10, 7], [10, 6], [10, 8]], score: [8, 10] }],
    ["season-title", "Season champion", { mode: "season", prior: [[10, 6], [10, 7], [10, 6], [10, 8]], score: [10, 8] }],
  ]],
  ["Tutorial, Free Play and other screens", [
    ["tutorial-complete", "Tutorial completion", { mode: "tutorial" }],
    ["free-play-exit", "Free Play pause and exit", { mode: "training" }],
    ["achievements", "Earned and claimed achievements", { panel: "records" }],
    ["chaos-rules", "Chaos modifier icons", { panel: "chaos" }],
  ]],
];

export const scenarios = new Map(groups.flatMap(([, entries]) => entries.map(
  ([id, title, data]) => [id, { ...data, title }],
)));
