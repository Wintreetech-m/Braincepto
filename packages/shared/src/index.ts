export const merchantDefaults = {
  name: "Murantix OÜ",
  address:
    "Harju maakond, Tallinn, Lasnamäe linnaosa, Vikerlase tn 13-107, 13616",
  country: "Estonia",
  registration: "17643989",
  email: "support@braincepto.com",
  phone: "+44 7537 134608",
};

export const games = [
  [
    "Water Works",
    "Logic",
    "Turn pipes to carry water from source to drain.",
    "⌁",
  ],
  [
    "Second Sense",
    "Precision",
    "Estimate a duration without watching a clock.",
    "◴",
  ],
  ["Memory Vault", "Memory", "Flip tiles and find the matching symbols.", "✦"],
  [
    "Eye Measure",
    "Perception",
    "Place a marker at the center of a polygon.",
    "⊙",
  ],
  ["Number Nest", "Numbers", "Put a shuffled grid of numbers in order.", "▦"],
  ["Perfect Pour", "Precision", "Fill a vessel to the requested level.", "◒"],
  ["Crowd Count", "Perception", "Estimate how many objects you saw.", "⠿"],
  ["Hidden Change", "Memory", "Spot the object that changed.", "◈"],
  ["Safe Passage", "Logic", "Navigate a grid of moving obstacles.", "↝"],
  ["Size Wise", "Perception", "Arrange shapes from smallest to largest.", "◉"],
  ["Reverse Recall", "Memory", "Repeat a sequence in reverse order.", "⤺"],
  ["Equal Cut", "Precision", "Divide a shape into two equal areas.", "◩"],
  ["Quick Count", "Perception", "Count only the symbols that match.", "✳"],
  ["Missing Piece", "Logic", "Find the tile that completes the pattern.", "◫"],
  ["Number Hunt", "Numbers", "Pick out a target number among lookalikes.", "⌕"],
  ["One Move", "Logic", "Fix the arrangement by moving a single piece.", "⇄"],
  ["Route Recall", "Memory", "Watch a route and trace it from memory.", "⤳"],
  [
    "Almost Twins",
    "Perception",
    "Find the only completely identical pair.",
    "◇",
  ],
  ["Next Move", "Logic", "Predict where an object goes next.", "↗"],
  [
    "Perfect Fit",
    "Precision",
    "Align and resize a shape to fit its outline.",
    "□",
  ],
  [
    "Weight Guess",
    "Logic",
    "Use balance scales to compare hidden weights.",
    "⚖",
  ],
  ["Flash Find", "Memory", "Recall all the places where marks appeared.", "✧"],
  [
    "Color Sense",
    "Perception",
    "Pick the one tile with a different shade.",
    "◐",
  ],
  [
    "Piece Exchange",
    "Logic",
    "Restore a scrambled geometric illustration.",
    "▧",
  ],
  ["Hidden Order", "Numbers", "Work out what comes next in a sequence.", "⋯"],
].map(([title, category, description, mark], index) => ({
  title,
  category,
  description,
  mark,
  index,
  slug: title.toLowerCase().replaceAll(" ", "-"),
}));
export type Game = (typeof games)[number];
export const featured = [0, 2, 4, 1, 11, 22, 16, 7].map(
  (index) => games[index],
);
export const categories = [
  "Memory",
  "Logic",
  "Numbers",
  "Perception",
  "Precision",
] as const;
export const currencies = ["USD", "EUR"] as const;
export type Currency = (typeof currencies)[number];
export const difficulties = ["Easy", "Medium", "Hard"] as const;
export const previewSeconds = 40;
export const previewMs = previewSeconds * 1000;
export const paidMs = 600000;
export const creditsPerGame = 25;
export const policyVersion = 3;
export const pricing = {
  min: 500,
  max: 50000,
  step: 500,
  initial: 2500,
  version: 1,
};
export function quote(amount: number, currency: string) {
  if (
    !currencies.some((code) => code === currency) ||
    !Number.isSafeInteger(amount) ||
    amount < pricing.min ||
    amount > pricing.max ||
    amount % pricing.step !== 0
  ) {
    throw new Error(
      "Choose USD or EUR and an amount between 5 and 500 in increments of 5.",
    );
  }
  return {
    currency: currency as Currency,
    amount,
    credits: amount,
    sessions: Math.floor(amount / creditsPerGame),
  };
}
export function money(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    amount / 100,
  );
}
export function dailyGame(date = new Date()) {
  return games[Math.floor(date.getTime() / 86400000) % games.length];
}
