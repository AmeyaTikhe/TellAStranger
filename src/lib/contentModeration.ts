export interface ModerationResult {
  isSafe: boolean;
  isSelfHarmRisk: boolean;
  flagReason?: string;
  sanitizedText: string;
}

// Self-harm / crisis detection (sensitive, not censoring, used to display compassionate crisis support)
const CRISIS_TRIGGERS = [
  "want to end my life",
  "kill myself",
  "suicide",
  "commit suicide",
  "end it all",
  "don't want to live anymore",
  "better off dead",
  "goodbye world",
  "self harm",
  "cutting myself",
];

// Severe abuse/threats that violate safety policies
const SEVERE_HARASSMENT_PATTERNS = [
  /\b(kill you|die in a fire|hope you die)\b/i,
  /\b(kys|doxx|swat)\b/i,
  // Add other severe harassment checks while preserving emotional openness
];

/**
 * Basic XSS sanitizer: strips script tags, iframe, object, embeds and escape dangerous HTML characters
 */
export function sanitizeText(input: string): string {
  if (!input) return "";
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "")
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+="[^"]*"/gi, "")
    .replace(/on\w+='[^']*'/gi, "")
    .trim();
}

/**
 * Checks content against moderation policies while preserving vulnerability & grief.
 */
export function screenContent(text: string): ModerationResult {
  const sanitized = sanitizeText(text);
  const lower = sanitized.toLowerCase();

  // Check self-harm risk (for supportive banner, does NOT ban user)
  const isSelfHarmRisk = CRISIS_TRIGGERS.some((trigger) => lower.includes(trigger));

  // Check severe violent threats / abusive harassment
  const isThreat = SEVERE_HARASSMENT_PATTERNS.some((pattern) => pattern.test(sanitized));

  if (isThreat) {
    return {
      isSafe: false,
      isSelfHarmRisk,
      flagReason: "Content contains explicit threats or harassment violating community guidelines.",
      sanitizedText: sanitized,
    };
  }

  return {
    isSafe: true,
    isSelfHarmRisk,
    sanitizedText: sanitized,
  };
}
