import { gameStorage } from "./storage.js";
import { cupAwards, cupDifficulties, cups, validateCup } from "./tournament.js";
import { afterQuickMatch, quickRating } from "./quick-difficulty.js";

import { emptyRewards, parseRewards, earnMatch } from "./progression.js";

const key = "volley-career";
export const achievements = [
  { id: "firstSave", name: "First Save", goal: "Make a diving save.", detail: "Complete a match in which a human athlete makes a diving save.", stat: "saves", target: 1, unit: "diving saves" },
  { id: "tenReturns", name: "Ten Returns", goal: "Trade ten returns in one rally.", detail: "Complete a match with ten qualifying returns in a single rally, counted across both sides.", stat: "longest", target: 10, unit: "returns" },
  { id: "cupChampion", name: "Cup Champion", goal: "Win a tournament cup.", detail: "Win a tournament final to claim its cup.", stat: "cups", target: 1, unit: "cups won" },
  { id: "firstWin", name: "First Win", goal: "Win a completed match.", detail: "Win a Quick Match, Classic match, cup round, or local 1v1 match as either human player.", stat: "wins", target: 1, unit: "wins" },
  { id: "powerFinish", name: "Power Finish", goal: "Score a point with a power shot.", detail: "Finish a match in which a human athlete scores a point with a powered shot that goes unreturned.", stat: "powered", target: 1, unit: "power shot points" },
  { id: "saveSpecialist", name: "Save Specialist", goal: "Make ten diving saves.", detail: "Make ten diving saves across completed matches. Saves by either human player count in local 1v1.", stat: "saves", target: 10, unit: "diving saves" },
];

export function achievementTotals(career) {
  const totals = { saves: 0, longest: 0, cups: 0, wins: 0, powered: 0 };
  for (const row of [...Object.values(career.solo), ...career.local]) {
    totals.longest = Math.max(totals.longest, row.longest);
    for (const stat of ["saves", "cups", "wins", "powered"]) totals[stat] += row[stat];
  }
  return totals;
}

function newlyEarned(career) {
  const totals = achievementTotals(career);
  return achievements.filter(({ id, stat, target }) => !career.unlocked.includes(id) && totals[stat] >= target);
}

export const soloModes = {
  "quick:easy": "Quick Match",
  "bot:easy": "Classic (Easy)",
  "bot:normal": "Classic (Normal)",
  "bot:hard": "Classic (Hard)",
  "tournament:easy": "City Cup",
  "tournament:normal": "State Cup",
  "tournament:hard": "Country Cup",
  "tournament:elite": "International Cup",
};

export function cupLockReason(career, tier) {
  if (!cupDifficulties.some(level => {
    const record = career.solo["bot:" + level];
    return record && record.wins + record.losses > 0;
  })) return "Finish a Classic Match";
  const missing = cupDifficulties.slice(0, tier).findIndex(level =>
    !career.solo["tournament:" + level]?.cups);
  return missing === -1 ? "" : "Win " + cups[missing] + " Cup";
}

export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
}

export const emptyRecord = () => ({ wins: 0, losses: 0, longest: 0, saves: 0, powered: 0, cups: 0 });
export const emptyCareer = () => ({
  version: 2, coinBalanceReset: true, wallet: emptyRewards(), solo: {}, local: [emptyRecord(), emptyRecord()], unlocked: [], processed: [],
});

const count = value => Number.isSafeInteger(value) && value >= 0;
const recordFields = Object.keys(emptyRecord());
const validRecord = row => row && recordFields.every(field => count(row[field]));

export function parseCareer(raw) {
  try {
    const data = JSON.parse(raw);
    if (![1, 2].includes(data?.version) || !data.solo || typeof data.solo !== "object" || Array.isArray(data.solo) ||
        !Object.entries(data.solo).every(([mode, row]) => Object.hasOwn(soloModes, mode) && validRecord(row)) ||
        !Array.isArray(data.local) || data.local.length !== 2 || !data.local.every(validRecord) ||
        !Array.isArray(data.unlocked) || !data.unlocked.every(id => achievements.some(item => item.id === id)) ||
        !Array.isArray(data.processed) || !data.processed.every(id => typeof id === "string" && /^[\w%:-]{1,120}$/.test(id)) ||
        (data.cup != null && !validateCup(data.cup))) return emptyCareer();
    if (Object.hasOwn(data, "quickRating")) data.quickRating = quickRating(data.quickRating);
    // Keep the marker so earlier builds sharing this origin recognize the saved balance.
    return { ...data, version: 2, coinBalanceReset: true, wallet: parseRewards(data.wallet, data.unlocked) };
  } catch {
    return emptyCareer();
  }
}

function addMatch(record, won, longest, side, champion = false) {
  return {
    wins: record.wins + Number(won),
    losses: record.losses + Number(!won),
    longest: Math.max(record.longest, longest),
    saves: record.saves + side.saves,
    powered: record.powered + side.powered,
    cups: record.cups + Number(champion),
  };
}

// The cup round ID identifies the same completion even when its old boundary resurfaces.
export function applyResult(career, result, nextCup, now = new Date()) {
  const { id, mode, difficulty, winner, longest, sides, champion } = result;
  const local = mode === "local";
  const cupWon = mode === "tournament" && champion && winner === 0;
  const group = mode + ":" + difficulty;
  if (!id || (!local && !Object.hasOwn(soloModes, group)) || career.processed.includes(id)) {
    return { career, notices: [], unlocked: [] };
  }

  const updated = { ...career, processed: [...career.processed, id] };
  if (mode === "quick" && result.score) {
    updated.quickRating = afterQuickMatch(career.quickRating, result.score, result.returns);
  }
  if (nextCup !== undefined) updated.cup = nextCup;
  const previous = local ? career.local[0] : career.solo[group] ?? emptyRecord();
  if (local) {
    updated.local = career.local.map((row, side) => addMatch(row, winner === side, longest, sides[side]));
  } else {
    updated.solo = { ...career.solo, [group]: addMatch(previous, winner === 0, longest, sides[0], cupWon) };
  }

  const unlocked = newlyEarned(updated);
  updated.unlocked = [...career.unlocked, ...unlocked.map(item => item.id)];
  const notices = [];
  if (longest > previous.longest) notices.push("New best rally · " + longest + " · " + (local ? "Local" : soloModes[group]));
  if (local) return { career: updated, notices, unlocked };
  const { wallet, receipt } = earnMatch(career.wallet, result, now);
  const cupBonus = cupWon
    ? cupAwards[cupDifficulties.indexOf(difficulty)].coins : 0;
  updated.wallet = cupBonus ? { ...wallet, coins: wallet.coins + cupBonus } : wallet;
  return { career: updated, notices, unlocked, receipt, cupBonus };
}

export function openCareer(storage = gameStorage) {
  let data = emptyCareer();
  let pending = false;
  let raw = null;
  let unavailable = false;
  try {
    raw = storage().getItem(key);
    data = parseCareer(raw);
  } catch { unavailable = true; }

  function write(next) {
    try {
      const target = storage();
      if (target.getItem(key) !== raw) throw new Error("Save changed");
      const serialized = JSON.stringify(next);
      target.setItem(key, serialized);
      raw = serialized;
      unavailable = false;
      return true;
    } catch {
      unavailable = true;
      return false;
    }
  }

  const store = {
    get data() {
      if (!pending) {
        try {
          const latest = storage().getItem(key);
          if (latest !== raw) {
            raw = latest;
            data = parseCareer(raw);
          }
        } catch { unavailable = true; }
      }
      return data;
    },
    get sessionOnly() { return pending || unavailable; },
    commit(next) {
      data = next;
      pending = true;
      return this.flush();
    },
    flush() {
      if (!pending || !write(data)) return false;
      pending = false;
      return true;
    },
    transact(update) {
      const outcome = update(this.data);
      if (!outcome.next) return outcome;
      if (!write(outcome.next)) return { status: "failed" };
      data = outcome.next;
      pending = false;
      return { status: "saved", amount: outcome.amount };
    },
  };
  const historical = newlyEarned(data);
  if (historical.length) store.commit({ ...data, unlocked: [...data.unlocked, ...historical.map(item => item.id)] });
  return store;
}
