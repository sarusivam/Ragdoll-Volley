import { gameStorage } from "./storage.js";
import { homeKits } from "./tournament.js";
import { shopKits, starterKits } from "./jerseys.js";
import { buyJersey, selectBall } from "./progression.js";
import { ballSkins, equippedBall, paintBall } from "./ball-skins.js";
import { coinAmount, walletCounter } from "./rewards-ui.js";

function read(key, fallback) {
  try { return JSON.parse(gameStorage().getItem(key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) {
  try { gameStorage().setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
const stored = read("volley-wardrobe", []);
const owned = new Set(Array.isArray(stored) ? stored : []);
let careerStore;
const profiles = read("volley-duo", []);
const legacyOrchid = persist => {
  try {
    const key = "volley-locker-edition";
    const edition = gameStorage().getItem(key);
    if (edition) return edition === "legacy";
    const old = ["tutorial", "career", "cup", "duo", "wardrobe", "court", "difficulty", "volume", "mute", "motion", "shake"]
      .some(name => gameStorage().getItem("volley-" + name) !== null);
    if (persist) gameStorage().setItem(key, old ? "legacy" : "current");
    return old;
  } catch { return false; }
};
export function roster() {
  const paid = careerStore?.data.wallet.kits ?? [];
  return [...starterKits, ...shopKits.filter(kit => kit.price && (owned.has(kit.name) || paid.includes(kit.id)))];
}
const tones = ["#f3c8a5", "#e6ad86", "#d3a077", "#bf805a", "#a66c54", "#86543e", "#724a38", "#50372e"];
export const duo = [];
export function loadLocker(store) {
  if (legacyOrchid(Boolean(store)) || (Array.isArray(profiles) && profiles.some(profile => profile?.kit === "Orchid"))) {
    owned.add("Orchid");
  }
  careerStore = store;
  for (const i of [0, 1]) {
    const profile = profiles?.[i];
    const kit = roster().find(item => item.name === profile?.kit) ?? homeKits[i];
    const skin = tones.includes(profile?.skin) ? profile.skin : kit.skin ?? homeKits[i].skin;
    duo[i] = { name: typeof profile?.name === "string" ? profile.name.slice(0,18) : "", kit, skin,
      hair: typeof profile?.hair === "string" && /^#[0-9a-f]{6}$/i.test(profile.hair) ? profile.hair : kit.hair ?? homeKits[i].hair };
  }
}
loadLocker();
export const appearance = (player, kit = player.kit) => ({ ...kit, skin: player.skin, hair: player.hair });
const hairColors = [
  ["Black", "#322c34"], ["Dark brown", "#533829"], ["Auburn", "#99482f"],
  ["Blond", "#e6bc68"], ["Silver", "#c5c8cb"], ["Teal", "#198e86"],
];

export function appearancePickers(player, refresh, label) {
  function picker(property, heading, choices) {
    const field = document.createElement("fieldset");
    field.className = "skin-picker";
    const legend = document.createElement("legend");
    legend.textContent = heading;
    field.append(legend);
    for (const [name, color] of choices) {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.title = name;
      swatch.style.setProperty("--tone", color);
      swatch.setAttribute("aria-label", label + " " + heading.toLowerCase() + " " + name);
      swatch.setAttribute("aria-pressed", String(player[property] === color));
      swatch.onclick = () => {
        player[property] = color;
        remember();
        for (const btn of field.querySelectorAll("button"))
          btn.setAttribute("aria-pressed", String(btn === swatch));
        refresh();
      };
      field.append(swatch);
    }
    return field;
  }
  const fields = document.createDocumentFragment();
  fields.append(picker("skin", "Skin tone", tones.map((color, i) => [String(i + 1), color])),
    picker("hair", "Hair color", hairColors));
  return fields;
}
export const playerName = i => duo[i].name.trim() || "Player " + (i + 1);
function remember() {
  return save("volley-duo", duo.map(p => ({ name: p.name, kit: p.kit.name, skin: p.skin, hair: p.hair })));
}
export function nameField(side, onEdit) {
  const profile = duo[side];
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.maxLength = 18;
  input.value = profile.name;
  input.placeholder = "Player " + (side + 1);
  input.oninput = () => {
    profile.name = input.value;
    remember();
    onEdit(playerName(side));
  };
  label.append(input.placeholder + " name", input);
  return label;
}
function picture(draw, kit, side = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 560;
  canvas.setAttribute("aria-hidden", "true");
  draw.portrait(canvas, kit, true, side);
  return canvas;
}
function ballShelf(wallet, onChange) {
  const collection = document.createElement("div");
  collection.className = "shop-collection";
  const filters = document.createElement("div");
  filters.className = "shop-filters records-tabs";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Filter balls");
  const shelf = document.createElement("div");
  shelf.className = "shop-grid";
  shelf.tabIndex = 0;
  shelf.setAttribute("role", "region");
  shelf.setAttribute("aria-label", "Ball collection");
  const grid = document.createElement("div");
  grid.className = "shop-card-grid";
  const empty = document.createElement("p");
  empty.textContent = "All balls are owned.";
  shelf.append(grid, empty);
  collection.append(filters, shelf);

  const model = document.createElement("section");
  model.className = "locker-preview ball-preview";
  const name = document.createElement("h3");
  const equippedLabel = document.createElement("p");
  equippedLabel.textContent = "Equipped ball";
  const preview = document.createElement("canvas");
  preview.width = preview.height = 240;
  preview.setAttribute("aria-hidden", "true");
  const receipt = document.createElement("p");
  receipt.className = "locker-receipt";
  receipt.setAttribute("role", "status");
  model.append(name, equippedLabel, preview, receipt);

  let filter = "Available";
  for (const label of ["Available", "Owned"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = () => {
      filter = label;
      shelf.scrollTop = 0;
      refresh();
    };
    filters.append(button);
  }
  const cards = ballSkins.map(ball => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "shop-card ball-card";
    card.style.setProperty("--swatch", ball.colors[1]);
    const thumbnail = document.createElement("canvas");
    thumbnail.width = thumbnail.height = 120;
    thumbnail.setAttribute("aria-hidden", "true");
    paintBall(thumbnail.getContext("2d"), 60, 60, 46, -.4, ball);
    const title = document.createElement("strong");
    title.textContent = ball.name;
    const status = document.createElement("span");
    status.className = "shop-kit-status";
    card.append(thumbnail, title, status);
    card.onclick = () => {
      if (equippedBall(careerStore.data.wallet) === ball) return;
      const result = careerStore.transact(data => selectBall(data, ball.id));
      if (result.status === "saved") {
        filter = "Owned";
        receipt.textContent = ball.name + " equipped.";
        onChange();
      } else {
        receipt.textContent = result.status === "unaffordable" ? "You need more coins for this ball." : "Couldn’t save the change. Try again.";
      }
      refresh();
      card.focus();
    };
    grid.append(card);
    return { ball, card, status };
  });
  function refresh() {
    const data = careerStore.data.wallet;
    const equipped = equippedBall(data);
    wallet.update();
    name.textContent = equipped.name;
    const context = preview.getContext("2d");
    context.clearRect(0, 0, 240, 240);
    paintBall(context, 120, 120, 88, -.4, equipped);
    for (const button of filters.children) button.setAttribute("aria-pressed", String(button.textContent === filter));
    let visible = 0;
    for (const { ball, card, status } of cards) {
      const owned = !ball.price || (data.balls ?? []).includes(ball.id);
      const active = ball === equipped;
      card.hidden = owned !== (filter === "Owned");
      if (!card.hidden) visible++;
      card.dataset.state = active ? "equipped" : owned ? "owned" : "available";
      card.setAttribute("aria-pressed", String(active));
      card.setAttribute("aria-disabled", String(active || (!owned && data.coins < ball.price)));
      card.setAttribute("aria-label", active ? ball.name + ", equipped" : owned ? "Equip " + ball.name :
        "Buy and equip " + ball.name + ", " + ball.price + " coins");
      status.textContent = active ? "Equipped" : owned ? "Equip" : "";
      if (!owned) status.append(coinAmount(ball.price));
    }
    empty.hidden = visible > 0;
  }
  return { collection, model, refresh };
}
export function shopPanel(root, draw, side = 0, updateHomeWallet = () => {}) {
  const bar = document.createElement("div");
  bar.className = "shop-bar";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Player locker");
  const wallet = walletCounter(careerStore);
  const count = document.createElement("span");
  count.className = "shop-count";
  count.setAttribute("role", "status");
  const shelf = document.createElement("div");
  shelf.className = "shop-grid";
  shelf.tabIndex = 0;
  shelf.setAttribute("role", "region");
  shelf.setAttribute("aria-label", "Jersey collection");
  const model = document.createElement("section");
  model.className = "locker-preview";
  const player = document.createElement("h3");
  const equipped = document.createElement("p");
  equipped.className = "locker-equipped";
  const selection = document.createElement("p");
  selection.className = "locker-selection";
  selection.setAttribute("role", "status");
  const receipt = document.createElement("p");
  receipt.className = "locker-receipt";
  receipt.setAttribute("role", "status");
  const avatar = picture(draw, appearance(duo[side]), side);
  const action = document.createElement("button");
  action.type = "button";
  action.className = "primary locker-action";
  const previews = duo.map(profile => profile.kit);
  const kitFilters = duo.map(() => "Available");
  let showingBalls = false;
  const tabs = duo.map((_, i) => {
    const tab = document.createElement("button");
    tab.type = "button";
    const thumbnail = document.createElement("canvas");
    thumbnail.width = thumbnail.height = 100;
    thumbnail.setAttribute("aria-hidden", "true");
    const label = document.createElement("b");
    label.textContent = "Player " + (i + 1);
    tab.append(thumbnail, label);
    tab.onclick = () => {
      if (side === i && !showingBalls) return;
      showingBalls = false;
      side = i;
      filter = kitFilters[i];
      receipt.textContent = "";
      shelf.scrollTop = 0;
      editProfile();
      refresh();
    };
    return tab;
  });
  const ballTab = document.createElement("button");
  ballTab.type = "button";
  ballTab.textContent = "Ball Shop";
  ballTab.onclick = () => {
    showingBalls = true;
    refresh();
  };
  bar.append(...tabs, ballTab, count, wallet.root);
  model.append(player, equipped, avatar, selection, action, receipt);
  const collection = document.createElement("div");
  collection.className = "shop-collection";
  const filters = document.createElement("div");
  filters.className = "shop-filters records-tabs";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Shop sections");
  let filter = "Available";
  const balls = ballShelf(wallet, updateHomeWallet);
  for (const label of ["Available", "Owned", "Appearance"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = () => {
      filter = kitFilters[side] = label;
      shelf.scrollTop = 0;
      receipt.textContent = "";
      if (label === "Appearance") editProfile();

      refresh();
    };
    filters.append(button);
  }
  const empty = document.createElement("p");
  empty.textContent = "No jerseys in this filter.";
  const profileEditor = document.createElement("section");
  profileEditor.className = "shop-profile-editor";
  profileEditor.setAttribute("aria-label", "Player appearance");
  collection.append(filters, shelf, empty, profileEditor);

  function editProfile() {
    const profile = duo[side];
    const label = nameField(side, name => { player.textContent = name; });
    profileEditor.replaceChildren(label, appearancePickers(profile, refresh, "Player " + (side + 1)));
  }

  const sections = Object.fromEntries(["Owned", "Available"].map(label => {
    const section = document.createElement("section");
    section.setAttribute("aria-label", label + " jerseys");
    const grid = document.createElement("div");
    grid.className = "shop-card-grid";
    section.append(grid);
    shelf.append(section);
    return [label, { section, grid }];
  }));
  const kits = shopKits;
  const cards = kits.map((kit, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "shop-card";
    card.dataset.order = index;
    card.style.setProperty("--swatch", kit.shirt);
    const status = document.createElement("span");
    status.className = "shop-kit-status";
    const shirt = document.createElement("canvas");
    shirt.width = shirt.height = 240;
    shirt.setAttribute("aria-hidden", "true");
    draw.uniform(shirt, kit);
    card.onclick = () => { previews[side] = kit; receipt.textContent = ""; refresh(); };
    card.append(shirt, status);
    return { card, status, kit };
  });

  function refresh() {
    const profile = duo[side], unlocked = roster();
    const kit = previews[side];
    const wearing = kit === profile.kit;
    draw.portrait(avatar, appearance(profile, kit), true, side);
    model.dataset.side = side;
    player.textContent = playerName(side);
    equipped.textContent = wearing ? "Equipped jersey" : "Previewing jersey";
    selection.textContent = "";
    const forSale = !unlocked.includes(kit);
    const short = forSale ? Math.max(0, kit.price - careerStore.data.wallet.coins) : 0;
    action.textContent = wearing ? "Equipped" : !forSale ? "Equip jersey" :
      short ? "Need " + short + " more coins" : "Buy";
    if (forSale) {
      if (short) selection.append(coinAmount(kit.price));
      if (!short) action.append(" · ", coinAmount(kit.price));
    }
    balls.model.hidden = balls.collection.hidden = !showingBalls;
    collection.hidden = showingBalls;
    ballTab.setAttribute("aria-pressed", String(showingBalls));
    model.hidden = showingBalls;
    count.hidden = showingBalls;
    action.hidden = filter === "Appearance" || showingBalls;
    action.setAttribute("aria-disabled", String(wearing || short > 0));
    profileEditor.hidden = filter !== "Appearance";
    shelf.hidden = filter === "Appearance" || showingBalls;
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-pressed", String(i === side && !showingBalls));
      draw.uniform(tab.querySelector("canvas"), duo[i].kit);
    });
    count.textContent = unlocked.length + " / " + kits.length + " owned";
    wallet.update();
    for (const button of filters.children) button.setAttribute("aria-pressed", String(button.textContent === filter));
    for (const { card, status, kit: item } of cards) {
      const group = unlocked.includes(item) ? "Owned" : "Available";
      const state = item === profile.kit ? "Equipped" : group;
      card.dataset.state = state.toLowerCase();
      card.setAttribute("aria-pressed", String(item === kit));
      if (group === "Available") status.replaceChildren(coinAmount(item.price));
      else status.textContent = state;
      card.setAttribute("aria-label", "Jersey " + item.number + ", " + state + (group === "Available" ? ", " + item.price + " coins" : ""));
      const target = sections[group].grid;
      if (card.parentElement !== target) {
        const next = [...target.children].find(sibling => Number(sibling.dataset.order) > Number(card.dataset.order));
        target.insertBefore(card, next ?? null);
      }
    }
    for (const [label, { section, grid }] of Object.entries(sections)) {
      section.hidden = !grid.childElementCount || filter !== label;
    }
    empty.hidden = showingBalls || filter === "Appearance" || Object.values(sections).some(({ section }) => !section.hidden);
    if (showingBalls) balls.refresh();
  }
  // Ignore the second click of a double-click on Buy after it becomes Equip.
  let lastBuy = -Infinity;
  action.onclick = event => {
    const kit = previews[side];
    if (duo[side].kit === kit || (event.detail > 1 && performance.now() - lastBuy < 650)) return;
    if (!roster().includes(kit)) {
      const outcome = careerStore.transact(data => buyJersey(data, kit.id));
      if (outcome.status === "saved") {
        lastBuy = performance.now();
        filter = kitFilters[side] = "Owned";
        shelf.scrollTop = 0;
        receipt.textContent = "Jersey unlocked · −" + outcome.amount + " coins";
        updateHomeWallet();
      } else if (outcome.status === "failed") {
        receipt.textContent = "Couldn’t save the purchase. Try again.";
      } else if (outcome.status === "unaffordable") {
        receipt.textContent = "Earn more coins to unlock this jersey.";
      }
      refresh();
      return;
    }
    duo[side].kit = kit;
    receipt.textContent = remember() ? "Jersey equipped for " + playerName(side) :
      "Equipped for this session only.";
    refresh();
  };
  refresh();
  root.append(bar, model, collection, balls.model, balls.collection);
}
export function showVersus(root, draw, game, info, skip, touch = false) {
  root.replaceChildren();
  const illustratedMatchup = ["bot", "local", "tournament", "survival", "season"].includes(game.mode);
  root.classList.toggle("local-versus", illustratedMatchup);
  root.classList.toggle("survival-versus", game.mode === "survival");
  root.style.setProperty("--pressure", game.survivalRound ?? 0);
  if (illustratedMatchup) {
    const title = game.mode === "bot" ? info + " · " + game.difficulty : info;
    matchup(root, draw, game, title, skip, touch);
    return;
  }
  game.players.forEach((player, i) => {
    const side = document.createElement("div");
    side.className = "vs-side";
    const name = document.createElement("strong");
    name.textContent = game.names[i];
    const hint = document.createElement("small");
    hint.textContent = i ? game.difficulty : touch ? "Drag to move · Up to jump · Release to dive" : "A D Move / W Jump / S Dive / Space Power";
    side.append(picture(draw, player.kit, i), name, hint);
    root.append(side);
  });
  const stamp = document.createElement("b");
  stamp.className = "vs-stamp";
  stamp.textContent = "VS";
  const title = document.createElement("span");
  title.textContent = info;
  const button = document.createElement("button");
  button.textContent = touch ? "Skip" : "Skip (Enter)";
  button.onclick = skip;
  root.append(stamp, title, button);
  root.hidden = false;
  button.focus();
}


function matchup(root, draw, game, info, skip, touch) {
  const backdrop = document.createElement("canvas");
  backdrop.width = 1200;
  backdrop.height = 480;
  backdrop.className = "matchup-court";
  backdrop.setAttribute("aria-hidden", "true");
  draw.preview(backdrop);

  const poster = document.createElement("div");
  poster.className = "matchup-poster";
  const title = document.createElement("h2");
  title.textContent = info;
  title.className = "matchup-title";
  const athletes = document.createElement("div");
  athletes.className = "matchup-athletes";

  for (const [i, player] of game.players.entries()) {
    const card = document.createElement("figure");
    card.className = "matchup-player";
    card.dataset.side = i;
    const caption = document.createElement("figcaption");
    const marker = document.createElement("span");
    marker.className = "matchup-marker";
    marker.textContent = "P" + (i + 1);
    const name = document.createElement("strong");
    name.textContent = game.names[i];
    caption.append(marker, name);
    card.append(picture(draw, player.kit, i), caption);
    athletes.append(card);
  }

  const stamp = document.createElement("b");
  stamp.className = "matchup-vs";
  stamp.textContent = "VS";
  athletes.append(stamp);
  const button = document.createElement("button");
  button.textContent = "Skip";
  button.onclick = skip;
  if (touch && game.mode === "local") {
    const hint = document.createElement("p");
    hint.className = "matchup-touch-hint";
    hint.textContent = "Press your half to move · P1 left · P2 right";
    poster.append(title, athletes, hint, button);
  } else poster.append(title, athletes, button);
  root.append(backdrop, poster);
  root.hidden = false;
  button.focus();
}
