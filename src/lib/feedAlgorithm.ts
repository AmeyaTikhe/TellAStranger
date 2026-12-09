export interface NoteFeedItem {
  id: string;
  authorId: string;
  authorPenName: string;
  authorCountry: string;
  authorCountryCode: string;
  authorCredibility: number;
  content: string;
  moodColor: string;
  commentCount: number;
  createdAt: Date;
  isRemoved: boolean;
}

export interface FeedWeights {
  recencyWeight: number;      // e.g. 0.35
  credibilityWeight: number;  // e.g. 0.25
  geoDiversityWeight: number; // e.g. 0.20
  newAuthorBoost: number;     // e.g. 0.20
}

export const DEFAULT_FEED_WEIGHTS: FeedWeights = {
  recencyWeight: 0.35,
  credibilityWeight: 0.25,
  geoDiversityWeight: 0.20,
  newAuthorBoost: 0.20,
};

/**
 * Calculates a composite score for a note in the feed.
 * Higher score = higher ranking in the organically distributed feed.
 */
export function calculateNoteScore(
  note: NoteFeedItem,
  viewerCountryCode?: string,
  unseenNoteIds?: Set<string>,
  weights: FeedWeights = DEFAULT_FEED_WEIGHTS
): number {
  const now = Date.now();
  const noteAgeHours = Math.max(0.1, (now - note.createdAt.getTime()) / (1000 * 60 * 60));

  // 1. Recency Decay (exponential half-life of 24 hours)
  // Ensures fresh notes stay relevant while giving older poignant notes a chance
  const recencyScore = Math.exp(-noteAgeHours / 24);

  // 2. Credibility normalization (baseline 100, min 50, max 200)
  // Normalized between 0.2 and 1.0 to never zero-out lower credibility users
  const rawCred = Math.min(200, Math.max(50, note.authorCredibility));
  const credibilityScore = 0.2 + ((rawCred - 50) / 150) * 0.8;

  // 3. Geographic diversity
  // Boost notes from different countries to create a global tapestry feel
  const isDifferentCountry = viewerCountryCode
    ? note.authorCountryCode.toUpperCase() !== viewerCountryCode.toUpperCase()
    : true;
  const geoScore = isDifferentCountry ? 1.0 : 0.7;

  // 4. New author boost (under 48 hours old note with low comment count gets guaranteed exposure)
  const isFreshNote = noteAgeHours < 48 && note.commentCount < 3;
  const newAuthorScore = isFreshNote ? 1.0 : 0.4;

  // 5. Unseen notes bonus
  const unseenBonus = unseenNoteIds && unseenNoteIds.has(note.id) ? 1.2 : 1.0;

  // Weighted composite score
  const compositeScore =
    (recencyScore * weights.recencyWeight +
      credibilityScore * weights.credibilityWeight +
      geoScore * weights.geoDiversityWeight +
      newAuthorScore * weights.newAuthorBoost) *
    unseenBonus;

  return compositeScore;
}

/**
 * Distributes feed with author diversity guard:
 * Prevents identical authors from occupying consecutive or majority positions.
 */
export function distributeFeed(
  notes: NoteFeedItem[],
  viewerCountryCode?: string,
  unseenNoteIds?: Set<string>,
  weights: FeedWeights = DEFAULT_FEED_WEIGHTS
): NoteFeedItem[] {
  // Filter out removed content
  const activeNotes = notes.filter((n) => !n.isRemoved);

  // Score each note
  const scoredNotes = activeNotes.map((note) => ({
    note,
    score: calculateNoteScore(note, viewerCountryCode, unseenNoteIds, weights),
  }));

  // Sort primarily by score with a small organic jitter (±5%) so the wall feels alive
  scoredNotes.sort((a, b) => {
    const jitterA = a.score * (0.95 + Math.random() * 0.1);
    const jitterB = b.score * (0.95 + Math.random() * 0.1);
    return jitterB - jitterA;
  });

  // Apply Author Diversity: prevent two notes by same author within 3 cards of each other
  const result: NoteFeedItem[] = [];
  const authorHistory: string[] = [];

  for (const item of scoredNotes) {
    const authorId = item.note.authorId;
    const recentAuthors = authorHistory.slice(-2); // last 2 authors

    if (recentAuthors.includes(authorId) && scoredNotes.length > 5) {
      // Defer note to slightly later to interleave authors
      continue;
    }

    result.push(item.note);
    authorHistory.push(authorId);
  }

  // Append any deferred notes to ensure no notes are lost
  for (const item of scoredNotes) {
    if (!result.includes(item.note)) {
      result.push(item.note);
    }
  }

  return result;
}
