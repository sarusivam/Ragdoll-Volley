import { homeKits } from "./tournament.js";

const specials = [
  { name: "Frost Peak", number: "12", shirt: "#effaff", trim: "#2562d4", shorts: "#173673", pattern: "peaks" },
  { name: "Tiger Club", number: "88", shirt: "#ff9428", trim: "#2b2330", shorts: "#312837", pattern: "tiger" },
  { name: "Night Sky", number: "09", shirt: "#222052", trim: "#f8ce62", shorts: "#443386", pattern: "stars" },
  { name: "Mint Rally", number: "35", shirt: "#86f1bc", trim: "#006754", shorts: "#075448", pattern: "racing" },
  { name: "Red Ace", number: "07", shirt: "#d52c39", trim: "#fff4cf", shorts: "#352b42", pattern: "diamonds" },
  { name: "Blue Pixel", number: "64", shirt: "#2449b1", trim: "#44edff", shorts: "#12265f", pattern: "pixel" },
  { name: "Lemon Drop", number: "53", shirt: "#ffe541", trim: "#753097", shorts: "#532072", pattern: "dots" },
  { name: "Miami Vice", number: "96", shirt: "#fc5f9c", trim: "#92fff1", shorts: "#143459", pattern: "split" },
  { name: "Solar Flare", shorts: "#693435", number: "27", shirt: "#a94e36", trim: "#ffce57", skin: "#724a38", hair: "#302927", pattern: "sunburst" },
  { name: "Deep Current", shorts: "#202e54", number: "33", shirt: "#304a83", trim: "#82ebda", skin: "#d3a077", hair: "#51382d", pattern: "current" },
  { name: "Pink Sands", shorts: "#713651", number: "44", shirt: "#bd567f", trim: "#ffdfae", skin: "#a66c54", hair: "#4b3340", pattern: "doubleHoop" },
  { name: "Black Gold", shorts: "#191a22", number: "10", shirt: "#191a22", trim: "#f4c45c", pattern: "gilded" },
  { name: "Reef Break", shorts: "#15545a", number: "24", shirt: "#007e88", trim: "#a8f3b5", pattern: "wave" },
  { name: "Voltage", shorts: "#382964", number: "77", shirt: "#6042ae", trim: "#deff71", pattern: "bolt" },
  { name: "Cherry Check", shorts: "#651f37", number: "19", shirt: "#af254d", trim: "#ffb9ad", pattern: "check" },
];
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
const stored = read("volley-wardrobe", []);
const owned = new Set(Array.isArray(stored) ? stored : []);
export const roster = () => [...homeKits, ...specials.filter(kit => owned.has(kit.name))];
const profiles = read("volley-duo", []);
const tones = ["#f3c8a5", "#e6ad86", "#d3a077", "#bf805a", "#a66c54", "#86543e", "#724a38", "#50372e"];
export const duo = [0, 1].map(i => {
  const profile = profiles?.[i];
  const kit = roster().find(item => item.name === profile?.kit) ?? homeKits[i];
  const skin = tones.includes(profile?.skin) ? profile.skin : kit.skin ?? homeKits[i].skin;
  return { name: typeof profile?.name === "string" ? profile.name.slice(0,18) : "", kit, skin,
    hair: typeof profile?.hair === "string" && /^#[0-9a-f]{6}$/i.test(profile.hair) ? profile.hair : kit.hair ?? homeKits[i].hair };
});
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
  save("volley-duo", duo.map(p => ({ name: p.name, kit: p.kit.name, skin: p.skin, hair: p.hair })));
}
function picture(draw, kit, side = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 560;
  canvas.setAttribute("aria-hidden", "true");
  draw.portrait(canvas, kit, true, side);
  return canvas;
}
export function shopPanel(root, draw) {
  const bar = document.createElement("div");
  bar.className = "shop-bar";
  const count = document.createElement("span");
  count.setAttribute("role", "status");
  const shelf = document.createElement("div");
  shelf.className = "shop-grid";
  let side = 0;
  const tabs = duo.map((_, i) => {
    const tab = document.createElement("button");
    tab.textContent = "Player " + (i + 1);
    tab.onclick = () => { side = i; refresh(); };
    return tab;
  });
  bar.append(...tabs, count);
  const kits = [...specials, ...homeKits];
  const actions = kits.map(kit => {
    const card = document.createElement("article");
    card.className = "shop-card";
    card.style.setProperty("--swatch", kit.shirt);
    const name = document.createElement("h3");
    name.textContent = kit.name;
    const shirt = document.createElement("canvas");
    shirt.width = shirt.height = 240;
    shirt.setAttribute("aria-hidden", "true");
    draw.uniform(shirt, kit);
    const action = document.createElement("button");
    action.onclick = () => {
      if (!homeKits.includes(kit) && !owned.has(kit.name)) {
        owned.add(kit.name);
        save("volley-wardrobe", [...owned]);
      }
      duo[side].kit = kit;
      remember();
      refresh();
    };
    card.append(shirt, name, action);
    shelf.append(card);
    return action;
  });
  function refresh() {
    tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", String(i === side)));
    const unlocked = roster();
    count.textContent = unlocked.length + " / " + kits.length + " owned";
    actions.forEach((action, i) => {
      const kit = kits[i];
      action.disabled = duo[side].kit === kit;
      action.textContent = action.disabled ? "Equipped ✓" : unlocked.includes(kit) ? "Equip" : "Equip free";
      action.setAttribute("aria-label", action.textContent + " " + kit.name + " #" + kit.number);
    });
  }
  refresh();
  root.append(bar, shelf);
}
export function setupPanel(root, draw, onStart) {
  const cards = document.createElement("div");
  cards.className = "duo-grid";
  duo.forEach((p, i) => {
    const card = document.createElement("section");
    card.className = "duo-card";
    card.innerHTML = '<div class="kit-art"></div><label></label><div class="kit-choice"><button type="button">‹</button><b></b><button type="button">›</button></div>';
    const label = card.querySelector("label");
    const input = document.createElement("input");
    input.maxLength = 18;
    input.setAttribute("aria-label", "Player " + (i + 1) + " name");
    input.value = playerName(i);
    input.placeholder = "Player " + (i + 1);
    input.oninput = () => { p.name = input.value; remember(); };
    label.append(input);
    const preview = picture(draw, appearance(p), i);
    card.querySelector(".kit-art").append(preview);
    const refresh = () => {
      draw.portrait(preview, appearance(p), true, i);
      card.querySelector("b").textContent = p.kit.name;
    };
    card.querySelectorAll("button").forEach((btn, j) => {
      btn.setAttribute("aria-label", (j ? "Next" : "Previous") + " kit for Player " + (i + 1));
      btn.onclick = () => {
        const kits = roster();
        p.kit = kits[(kits.indexOf(p.kit) + (j ? 1 : -1) + kits.length) % kits.length];
        remember(); refresh();
      };
    });
    card.append(appearancePickers(p, refresh, "Player " + (i + 1)));
    card.querySelector("b").textContent = p.kit.name;
    cards.append(card);
  });
  const play = document.createElement("button");
  play.className = "primary cup-start";
  play.textContent = "Choose map";
  play.onclick = onStart;
  root.append(cards, play);
}
export function showVersus(root, draw) {
  root.replaceChildren();
  duo.forEach((p, i) => {
    const side = document.createElement("div");
    side.className = "vs-side";
    const name = document.createElement("strong");
    name.textContent = playerName(i);
    side.append(picture(draw, appearance(p), i), name);
    root.append(side);
  });
  const stamp = document.createElement("b");
  stamp.className = "vs-stamp";
  stamp.textContent = "VS";
  root.append(stamp);
  root.hidden = false;
}
