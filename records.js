import { achievements, achievementTotals, soloModes } from "./career.js";
import { rewards } from "./progression.js";
import { claimControl } from "./rewards-ui.js";
import { achievementArt } from "./achievement-art.js";

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function renderRecords(container, store, wallet, names, openAchievement, openDaily, reduced, playClaim) {
  const career = store.data;
  const solo = Object.entries(soloModes)
    .filter(([mode]) => Object.hasOwn(career.solo, mode))
    .map(([mode, name]) => ({ name, record: career.solo[mode] }));
  const local = career.local.map((record, side) => ({ name: names[side], record, side }));
  const nav = element("div", undefined, "records-tabs");
  nav.setAttribute("role", "group");
  nav.setAttribute("aria-label", "Progression sections");
  const content = element("div", undefined, "records-content");
  content.tabIndex = 0;
  content.setAttribute("role", "region");
  const views = [
    ["Achievements", () => achievementCards(store, wallet, openAchievement, reduced, playClaim)],
    ["Solo", () => table(solo, "Solo records", "Finish a Quick Match, Classic match, or cup round to start your solo record.", true)],
    ["1v1", () => table(local, "1v1 records", "Finish a 2 Player match to start both players’ records.")],
  ];
  for (const [label, render] of views) {
    const button = element("button", label);
    button.type = "button";
    button.onclick = () => {
      for (const choice of nav.children) choice.setAttribute("aria-pressed", String(choice === button));
      content.dataset.section = label;
      content.setAttribute("aria-label", label);
      content.replaceChildren(render());
      content.scrollTop = 0;
      content.scrollLeft = 0;
    };
    nav.append(button);
  }
  const daily = element("button", "Daily Challenge", "daily-link");
  daily.type = "button";
  daily.onclick = openDaily;
  nav.firstElementChild.after(daily);
  container.append(nav, content);
  nav.firstElementChild.click();
}

function achievementProgress(career, item, totals) {
  const { id, stat, target, unit } = item;
  const unlocked = career.unlocked.includes(id);
  const current = unlocked ? target : Math.min(target, totals[stat]);
  const state = unlocked ? "unlocked" : current > 0 ? "progress" : "locked";
  return { current, target, unit, state };
}

function statusBadge(state) {
  const labels = { unlocked: "Unlocked", progress: "In Progress", locked: "Locked", claimed: "Claimed" };
  const badge = element("span", labels[state], "achievement-status");
  badge.dataset.state = state;
  return badge;
}

function progressDisplay({ current, target, unit }, completion = false) {
  const display = element("span", undefined, "achievement-progress");
  const text = current + (completion ? " of " : " / ") + target + " " + unit;
  const meter = document.createElement("progress");
  meter.max = target;
  meter.value = current;
  meter.setAttribute("aria-hidden", "true");
  display.append(element("span", text), meter);
  return display;
}

function achievementCards(store, wallet, openAchievement, reduced, playClaim) {
  const career = store.data;
  const section = element("section", undefined, "achievements-board");
  const header = element("header", undefined, "achievement-overview");
  const total = achievements.length;
  const unlocked = achievements.filter(({ id }) => career.unlocked.includes(id)).length;
  header.append(element("h3", "Achievements"), progressDisplay({ current: unlocked, target: total, unit: "unlocked" }, true));
  const totals = achievementTotals(career);
  const list = element("ul", undefined, "achievement-list");
  for (const item of achievements) {
    const { id, name, goal } = item;
    const progress = achievementProgress(career, item, totals);
    const listItem = element("li", undefined, "achievement-shell");
    listItem.dataset.state = progress.state;
    const card = element("button", undefined, "achievement-card");
    card.type = "button";
    card.dataset.achievement = id;
    card.dataset.state = progress.state;
    card.setAttribute("aria-labelledby", id + "-title");
    card.setAttribute("aria-describedby", id + "-status " + id + "-goal");
    const art = element("span", undefined, "achievement-plate");
    const rewardId = "achievement:" + id;
    const status = statusBadge(career.wallet.claims.includes(rewardId) ? "claimed" : progress.state);
    status.id = id + "-status";
    art.append(achievementArt(id));
    const caption = element("span", undefined, "achievement-caption");
    const title = element("strong", name);
    title.id = id + "-title";
    const goalText = element("span", goal, "achievement-goal");
    goalText.id = id + "-goal";
    caption.append(status, title, goalText);
    if (progress.target > 1) {
      const meter = progressDisplay(progress);
      meter.id = id + "-progress";
      card.setAttribute("aria-describedby", card.getAttribute("aria-describedby") + " " + meter.id);
      caption.append(meter);
    }
    card.append(art, caption);
    card.onclick = () => openAchievement(id);
    const reward = claimControl(store, rewardId, rewards.achievement, wallet, reduced, playClaim, progress.state === "unlocked");
    reward.querySelector("button").setAttribute("aria-describedby", title.id);
    reward.addEventListener("rewardclaimed", () => {
      status.textContent = "Claimed";
      status.dataset.state = "claimed";
    });
    listItem.append(card, reward);
    list.append(listItem);
  }
  section.append(header, list);
  return section;
}

export function renderAchievement(container, store, id, wallet, reduced, playClaim) {
  const career = store.data;
  const item = achievements.find(item => item.id === id);
  const { detail: goal, name } = item;
  const progress = achievementProgress(career, item, achievementTotals(career));
  const detail = element("section", undefined, "achievement-detail");
  detail.dataset.achievement = id;
  detail.dataset.state = progress.state;
  const art = element("div", undefined, "achievement-plate");
  art.append(achievementArt(id));
  const copy = element("div", undefined, "achievement-detail-copy");
  const heading = element("h3", name);
  heading.tabIndex = -1;
  heading.id = "achievement-name";
  detail.setAttribute("aria-labelledby", heading.id);
  const rewardId = "achievement:" + id;
  const status = statusBadge(career.wallet.claims.includes(rewardId) ? "claimed" : progress.state);
  copy.append(status, heading, element("p", goal), progressDisplay(progress));
  const reward = claimControl(store, rewardId, rewards.achievement, wallet, reduced, playClaim, progress.state === "unlocked");
  reward.addEventListener("rewardclaimed", () => {
    status.textContent = "Claimed";
    status.dataset.state = "claimed";
  });
  detail.append(art, copy, reward);
  container.append(detail);
}

export function renderUnlocks(container, unlocked, reveal, side) {
  if (!unlocked?.length) return;
  const strip = element("div", undefined, "achievement-unlocks");
  strip.dataset.side = side;
  if (reveal) strip.classList.add("reveal-unlocks");
  strip.append(element("strong", unlocked.length === 1 ? "Achievement unlocked" : "Achievements unlocked"));
  const list = element("ul");
  for (const { id, name } of unlocked) {
    const item = element("li");
    item.append(achievementArt(id), element("span", name));
    list.append(item);
  }
  strip.append(list);
  container.append(strip);
}

function table(rows, label, emptyMessage, showCups = false) {
  if (!rows.some(({ record }) => record.wins + record.losses)) {
    return element("p", emptyMessage, "records-empty");
  }

  const table = element("table", undefined, "career-table");
  table.setAttribute("aria-label", label);
  const header = table.createTHead().insertRow();
  const labels = [showCups ? "Mode / difficulty" : "Player", "Wins", "Losses", "Played", "Best rally", "Diving saves", "Power shot points"];
  if (showCups) labels.push("Cups");
  for (const label of labels) {
    const cell = element("th", label);
    cell.scope = "col";
    header.append(cell);
  }

  const body = table.createTBody();
  for (const { name, record, side } of rows) {
    const row = body.insertRow();
    const title = element("th");
    title.scope = "row";
    const identity = element("span", undefined, "record-identity");
    if (side !== undefined) {
      const marker = element("span", "P" + (side + 1), "record-side");
      marker.dataset.side = side;
      marker.setAttribute("aria-label", "Player " + (side + 1));
      identity.append(marker);
    }
    identity.append(element("span", name));
    title.append(identity);
    row.append(title);
    const values = [record.wins, record.losses, record.wins + record.losses,
      record.longest, record.saves, record.powered];
    if (showCups) values.push(record.cups);
    for (const value of values) row.insertCell().textContent = value;
  }
  return table;
}
