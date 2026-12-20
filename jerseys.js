import { homeKits } from "./tournament.js";

export const rewardKit = Object.freeze({
  id: "courtside-comet", name: "Courtside Comet", number: "31",
  shirt: "#253469", shorts: "#192547", trim: "#96fff0", pattern: "comet", price: 150,
});

const designs = [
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
const designPrices = {
  "Mint Rally": 100, "Lemon Drop": 100,
  "Frost Peak": 125, "Red Ace": 125, "Pink Sands": 125,
  "Tiger Club": 150, "Blue Pixel": 150, "Cherry Check": 150,
  "Miami Vice": 175, "Reef Break": 175, "Deep Current": 175,
  "Night Sky": 200, "Solar Flare": 200, "Voltage": 200,
  "Black Gold": 225,
};

export const starterKits = homeKits.slice(0, 2);
export const shopKits = [
  ...starterKits,
  { ...homeKits[2], id: "orchid", price: 100 },
  rewardKit,
  ...designs.map(kit => ({ ...kit, id: kit.name.toLowerCase().replaceAll(" ", "-"), price: designPrices[kit.name] })),
].sort((a, b) => (a.price ?? 0) - (b.price ?? 0) || a.name.localeCompare(b.name, "en"));
export const purchasableKits = shopKits.filter(kit => kit.price);

export function chooseOpponentJersey(human, previous, random = Math.random) {
  const opponents = shopKits.filter(kit => kit.name !== human.name);
  const fresh = opponents.filter(kit => kit.name !== previous);
  const choices = fresh.length ? fresh : opponents;
  return choices[Math.floor(random() * choices.length)];
}

export function dressOpponent(profile, jersey) {
  if (!jersey) return profile;
  const { name, number, shirt, trim, shorts, pattern } = jersey;
  return { ...profile, number, shirt, trim, shorts, pattern, jersey: name };
}
