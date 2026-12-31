export interface MoodConfig {
  id: string;
  label: string;
  hex: string;
  emoji: string;
  textColor: string;
  ambientBg: string; // Subtle atmospheric background for the page
  expandedBg: string; // Darkened matching background when note is expanded
  expandedOverlay: string; // Translucent backdrop overlay matching expandedBg
}

export const MOODS: Record<string, MoodConfig> = {
  happy: {
    id: "happy",
    label: "Happy",
    hex: "#ffd500",
    emoji: "😊",
    textColor: "#1f1d1a",
    ambientBg: "linear-gradient(180deg, #FDF9E7 0%, #F8F4DC 100%)",
    expandedBg: "#c96d0c",
    expandedOverlay: "rgba(201, 109, 12, 0.72)",
  },
  romantic: {
    id: "romantic",
    label: "Romantic",
    hex: "#fa2a55",
    emoji: "💌",
    textColor: "#ffffff",
    ambientBg: "linear-gradient(180deg, #FDF0F2 0%, #FAEDEF 100%)",
    expandedBg: "#9e1738",
    expandedOverlay: "rgba(158, 23, 56, 0.72)",
  },
  cunty: {
    id: "cunty",
    label: "Cunty",
    hex: "#fa008a",
    emoji: "💅",
    textColor: "#ffffff",
    ambientBg: "linear-gradient(180deg, #FDEEF6 0%, #F8E5F0 100%)",
    expandedBg: "#9c0e5e",
    expandedOverlay: "rgba(156, 14, 94, 0.72)",
  },
  sad: {
    id: "sad",
    label: "Sad",
    hex: "#3A00e7",
    emoji: "🌧️",
    textColor: "#ffffff",
    ambientBg: "linear-gradient(180deg, #EFEFFC 0%, #E7E7F9 100%)",
    expandedBg: "#24148a",
    expandedOverlay: "rgba(36, 20, 138, 0.74)",
  },
  motivational: {
    id: "motivational",
    label: "Motivational / Fired Up",
    hex: "#fa4616",
    emoji: "🔥",
    textColor: "#ffffff",
    ambientBg: "linear-gradient(180deg, #FDF2ED 0%, #F9EBE3 100%)",
    expandedBg: "#a82a0b",
    expandedOverlay: "rgba(168, 42, 11, 0.72)",
  },
  cream: {
    id: "cream",
    label: "Thoughts",
    hex: "#FDFBF7",
    emoji: "✨",
    textColor: "#2C2825",
    ambientBg: "linear-gradient(180deg, #F8F6F0 0%, #F4F0E8 100%)",
    expandedBg: "#4f5d7a",
    expandedOverlay: "rgba(79, 93, 122, 0.72)",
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
