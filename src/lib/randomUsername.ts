const ADJECTIVES = [
  "Gentle",
  "Velvet",
  "Silent",
  "Amber",
  "Moonlit",
  "Rustling",
  "Misted",
  "Autumn",
  "Midnight",
  "Whispering",
  "Starlit",
  "Quiet",
  "Wandering",
  "Golden",
  "Lunar",
  "Cedar",
  "Indigo",
  "Cozy",
  "Paper",
  "Drifting",
  "Tender",
  "Hollow",
  "Sunlit",
  "Silver",
];

const NOUNS = [
  "Parchment",
  "Breeze",
  "Lantern",
  "Horizon",
  "Willow",
  "Echo",
  "River",
  "Feather",
  "Rain",
  "Pine",
  "Silhouette",
  "Sparrow",
  "Pebble",
  "Meadow",
  "Cloud",
  "Haven",
  "Leaf",
  "Heart",
  "Shadow",
  "Petal",
  "Harbor",
  "Tea",
];

export function generateRandomPenName(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${adj}${noun}${num}`;
}
