import { challengeFor, claimReward, dailyId, rewards } from "./progression.js";
import { achievementArt } from "./achievement-art.js";

function node(tag, content, className) {
  const item = document.createElement(tag);
  item.textContent = content;
  if (className) item.className = className;
  return item;
}

function coin() {
  const token = node("i", "", "reward-coin");
  token.setAttribute("aria-hidden", "true");
  return token;
}

export function coinAmount(value) {
  const amount = node("span", "", "coin-amount");
  amount.append(node("span", String(value)), coin(), node("span", " coins", "sr-only"));
  return amount;
}

export function walletCounter(store) {
  const root = node("div", "", "wallet-counter");
  const amount = node("b", "");
  const session = node("small", "", "wallet-session");
  const update = () => {
    amount.textContent = store.data.wallet.coins + " coins";
    session.textContent = store.sessionOnly ? "Session only" : "";
  };
  root.append(coin(), amount, session);
  root.setAttribute("role", "status");
  update();
  return { root, update };
}

function rewardMotion(button, wallet, reduced, playClaim) {
  const pulse = () => {
    playClaim();
    if (!wallet.isConnected || !wallet.closest("dialog")?.open) return;
    wallet.animate([{ backgroundColor: "#fff5ba" }, { backgroundColor: "#ffd674" }], { duration: 360 });
  };
  if (reduced) {
    pulse();
    return;
  }
  const start = button.getBoundingClientRect(), end = wallet.getBoundingClientRect();
  const x = start.x + start.width / 2, y = start.y + start.height / 2;
  const dialog = wallet.closest("dialog");
  for (let i = 0; i < 6; i++) {
    const token = coin();
    token.classList.add("flying-coin");
    token.style.left = x + "px";
    token.style.top = y + "px";
    dialog.append(token);
    const spread = (i - 2.5) * 14;
    const finishX = end.x + 14 - x, finishY = end.y + end.height / 2 - y;
    const animation = token.animate([
      { transform: "translate(-50%, -50%) scale(.35)", opacity: 0 },
      { transform: `translate(${spread}px, ${-25 - Math.abs(spread)}px) rotate(${spread * 3}deg) scale(1.2)`, opacity: 1, offset: .36 },
      { transform: `translate(${finishX}px, ${finishY}px) rotate(360deg) scale(.35)`, opacity: .15 },
    ], { duration: 590, delay: i * 36, easing: "ease-in-out", fill: "both" });
    animation.onfinish = () => { token.remove(); if (i === 5) pulse(); };
    animation.oncancel = () => token.remove();
  }
}

export function claimControl(store, id, amount, wallet, reduced, playClaim) {
  const controls = node("div", "", "reward-claim");
  const achievement = id.startsWith("achievement:");
  const button = node("button", "", achievement ? "achievement-claim" : "primary");
  button.type = "button";
  const feedback = node("span", "", "reward-feedback");
  feedback.setAttribute("role", "status");
  function refresh() {
    const claimed = store.data.wallet.claims.includes(id);
    if (claimed) {
      button.textContent = "Claimed";
      button.removeAttribute("aria-label");
    } else if (achievement) {
      button.replaceChildren("Claim · ", coinAmount(amount));
      button.setAttribute("aria-label", "Claim " + amount + " coins");
    } else button.textContent = "Claim +" + amount;
    button.setAttribute("aria-disabled", String(claimed));
  }
  button.onclick = () => {
    if (button.getAttribute("aria-disabled") === "true") return;
    const result = store.transact(data => claimReward(data, id));
    if (result.status === "saved") {
      rewardMotion(button, wallet.root, reduced, playClaim);
      feedback.textContent = "+" + result.amount + " coins";
    } else if (result.status === "failed") {
      feedback.textContent = "Couldn’t save the claim. Try again.";
    } else if (result.status === "unearned") {
      feedback.textContent = "This reward is no longer available.";
    }
    wallet.update();
    refresh();
    if (store.data.wallet.claims.includes(id)) controls.dispatchEvent(new Event("rewardclaimed", { bubbles: true }));
  };
  refresh();
  controls.append(button, feedback);
  return controls;
}

export function renderDaily(root, store, wallet, reduced, play, playClaim, id = dailyId()) {
  const { daily, claims } = store.data.wallet;
  const available = Object.keys(daily).filter(key =>
    key !== id && daily[key] === challengeFor(key).target && !claims.includes(key)).sort();
  const list = node("div", "", "daily-list");
  for (const key of [id, ...available]) {
    const goal = challengeFor(key);
    const progress = daily[key] ?? 0;
    const completed = progress === goal.target;
    const card = node("section", "", "daily-card");
    card.dataset.state = completed ? "unlocked" : "progress";
    const plate = node("div", "", "achievement-plate");
    const reward = coinAmount(rewards.daily);
    reward.classList.add("challenge-reward");
    plate.append(achievementArt(goal.art), reward);
    const content = node("div", "", "daily-copy");
    const status = node("span", claims.includes(key) ? "Claimed" : completed ? "Ready to Claim" : "In Progress", "achievement-status");
    status.dataset.state = card.dataset.state;
    const meter = node("progress", "");
    meter.max = goal.target;
    meter.value = progress;
    meter.setAttribute("aria-label", goal.unit);
    content.append(status, node("h3", goal.name),
      node("strong", progress + " / " + goal.target + " " + goal.unit), meter,
      node("p", goal.modes));
    if (key !== id) content.append(node("small", "Earned " + key.slice(6)));
    if (completed) {
      const claim = claimControl(store, key, rewards.daily, wallet, reduced, playClaim);
      claim.addEventListener("rewardclaimed", () => { status.textContent = "Claimed"; });
      content.append(claim);
    }
    if (key === id && !completed) {
      const button = node("button", "Play Quick Match", "primary daily-play");
      button.type = "button";
      button.onclick = play;
      content.append(button);
    }
    card.append(plate, content);
    list.append(card);
  }
  root.append(list);
}
