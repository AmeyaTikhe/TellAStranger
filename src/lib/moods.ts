export interface MoodConfig {
  id: string;
  label: string;
  hex: string;
  emoji: string;
  textColor: string;
  ambientBg: string; // Subtle atmospheric background for the page
}

export const MOODS: Record<string, MoodConfig> = {
  happy: {
    id: "happy",
    label: "Happy",
    hex: "#ffd500",
    emoji: "😊",
    textColor: "#1f1d1a",
    ambientBg: "linear-gradient(180deg, #FDF9E7 0%, #F8F4DC 100%)",
  },
  romantic: {
    id: "romantic",
    label: "Romantic",
    hex: "#fa2a55",
    emoji: "💌",
    textColor: "#ffffff",
    ambientBg: "linear-gradient(180deg, #FDF0F2 0%, #FAEDEF 100%)",
  },
  cunty: {
    id: "cunty",
    label: "Cunty",
    hex: "#fa008a",
    emoji: "💅",
    textColor: "#ffffff",
    ambientBg: "linear-gradient(180deg, #FDEEF6 0%, #F8E5F0 100%)",
  },
  sad: {
    id: "sad",
    label: "Sad",
    hex: "#3A00e7",
    emoji: "🌧️",
    textColor: "#ffffff",
    ambientBg: "linear-gradient(180deg, #EFEFFC 0%, #E7E7F9 100%)",
  },
  motivational: {
    id: "motivational",
    label: "Motivational / Fired Up",
    hex: "#fa4616",
    emoji: "🔥",
    textColor: "#ffffff",
    ambientBg: "linear-gradient(180deg, #FDF2ED 0%, #F9EBE3 100%)",
  },
  cream: {
    id: "cream",
    label: "Thoughts",
    hex: "#FDFBF7",
    emoji: "✨",
    textColor: "#2C2825",
    ambientBg: "linear-gradient(180deg, #F8F6F0 0%, #F4F0E8 100%)",
  },
};

export const MOOD_LIST = [
  MOODS.happy,
  MOODS.romantic,
  MOODS.cunty,
  MOODS.sad,
  MOODS.motivational,
];

export function getMood(moodId?: string): MoodConfig {
  if (!moodId) return MOODS.cream;
  const lower = moodId.toLowerCase();
  // Map older color names if present in seeded notes
  if (lower === "yellow") return MOODS.happy;
  if (lower === "pink") return MOODS.romantic;
  if (lower === "lavender") return MOODS.cunty;
  if (lower === "blue") return MOODS.sad;
  if (lower === "orange") return MOODS.motivational;
  return MOODS[lower] || MOODS.cream;
}
