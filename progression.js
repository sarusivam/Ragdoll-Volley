import { purchasableKits, rewardKit } from "./jerseys.js";
import { ballSkins, equippedBall } from "./ball-skins.js";
export { rewardKit } from "./jerseys.js";

export const rewards = Object.freeze({ match: 10, win: 5, daily: 15, achievement: 10 });
const goals = [
  { name: "Complete one Quick Match", target: 1, unit: "match", art: "firstWin", modes: "Quick Match", value: result => Number(result.mode === "quick") },
  { name: "Make five diving saves", target: 5, unit: "saves", art: "saveSpecialist", modes: "Quick Match, Classic, and solo cups", accumulates: true, value: result => result.sides[0].saves },
  { name: "Reach ten returns in one rally", target: 10, unit: "returns", art: "tenReturns", modes: "Quick Match, Classic, and solo cups", value: result => result.longest },
];

export function dailyId(now = new Date()) {
  return "daily:" + [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, index) => String(part).padStart(index ? 2 : 4, "0")).join("-");
}

export function challengeFor(id) {
  if (typeof id !== "string" || !/^daily:\d{4}-\d{2}-\d{2}$/.test(id)) return null;
  const date = id.slice(6);
  const stamp = Date.parse(date + "T00:00:00Z");
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== date) return null;
  const day = stamp / 86400000;
  return goals[((day % goals.length) + goals.length) % goals.length];
}

export const emptyRewards = () => ({ coins: 0, daily: {}, claims: [], kits: [] });
const count = value => Number.isSafeInteger(value) && value >= 0;

export function parseRewards(value, unlocked) {
  const clean = emptyRewards();
  if (!value || typeof value !== "object") return clean;
  if (count(value.coins)) clean.coins = value.coins;
  for (const [id, progress] of Object.entries(value.daily ?? {})) {
    const goal = challengeFor(id);
    if (goal && count(progress) && progress <= goal.target) clean.daily[id] = progress;
  }
  if (Array.isArray(value.claims)) {
    clean.claims = [...new Set(value.claims.filter(id => typeof id === "string" &&
      (id.startsWith("achievement:") ? unlocked.includes(id.slice(12)) :
        challengeFor(id)?.target === clean.daily[id] && Object.hasOwn(clean.daily, id))))];
  }
  if (Array.isArray(value.kits)) clean.kits = purchasableKits.filter(kit => value.kits.includes(kit.id)).map(kit => kit.id);
  if (Array.isArray(value.balls)) clean.balls = ballSkins.filter(ball => ball.price && value.balls.includes(ball.id)).map(ball => ball.id);
  if (typeof value.ball === "string") clean.ball = equippedBall({ ...clean, ball: value.ball }).id;
  return clean;
}

export function selectBall(career, id) {
  const ball = ballSkins.find(item => item.id === id);
  if (!ball) return { status: "unavailable" };
  const wallet = career.wallet;
  if (equippedBall(wallet) === ball) return { status: "equipped" };
  const balls = wallet.balls ?? [];
  const amount = balls.includes(id) ? 0 : ball.price;
  if (wallet.coins < amount) return { status: "unaffordable" };
  return { amount, next: { ...career, wallet: {
    ...wallet, coins: wallet.coins - amount, balls: amount ? [...balls, id] : balls, ball: id,
  } } };
}

export function earnMatch(wallet, result, now) {
  const bonus = result.winner === 0 ? rewards.win : 0;
  const receipt = ["Match +" + rewards.match + (bonus ? " · Win +" + bonus : "")];
  const today = dailyId(now);
  const id = result.challengeId;
  const daily = Object.fromEntries(Object.entries(wallet.daily).filter(([key, value]) =>
    key === today || key === id || value === challengeFor(key).target));
  const goal = challengeFor(id);
  if (goal) {
    const previous = daily[id] ?? 0;
    const current = Math.min(goal.target, Math.max(previous, goal.accumulates ? previous + goal.value(result) : goal.value(result)));
    if (current > previous) {
      daily[id] = current;
      receipt.push("Daily Challenge · " + current + " / " + goal.target + " " + goal.unit +
        (current === goal.target ? " · Ready to Claim" : ""));
    }
    if (id !== today && daily[id] !== goal.target) delete daily[id];
  }
  return { wallet: { ...wallet, daily, coins: wallet.coins + rewards.match + bonus }, receipt };
}

export function claimReward(career, id) {
  if (typeof id !== "string") return { status: "unearned" };
  const wallet = career.wallet;
  if (wallet.claims.includes(id)) return { status: "claimed" };
  const goal = challengeFor(id);
  const amount = goal && wallet.daily[id] === goal.target ? rewards.daily :
    id.startsWith("achievement:") && career.unlocked.includes(id.slice(12)) ? rewards.achievement : 0;
  if (!amount) return { status: "unearned" };
  return { amount, next: { ...career, wallet: { ...wallet, coins: wallet.coins + amount, claims: [...wallet.claims, id] } } };
}

export function buyJersey(career, id = rewardKit.id) {
  const kit = purchasableKits.find(item => item.id === id);
  if (!kit) return { status: "unavailable" };
  const wallet = career.wallet;
  if (wallet.kits.includes(id)) return { status: "owned" };
  if (wallet.coins < kit.price) return { status: "unaffordable" };
  return { amount: kit.price, next: { ...career, wallet: {
    ...wallet, coins: wallet.coins - kit.price, kits: [...wallet.kits, id],
  } } };
}
