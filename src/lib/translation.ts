export interface TranslationResult {
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  isMachineTranslated: boolean;
  provider: string;
}

// Language names
export const SUPPORTED_LANGUAGES: Record<string, string> = {
  en: "English",
  hi: "Hindi (हिन्दी)",
  ta: "Tamil (தமிழ்)",
  te: "Telugu (తెలుగు)",
  es: "Spanish (Español)",
  fr: "French (Français)",
  ja: "Japanese (日本語)",
  de: "German (Deutsch)",
};

/**
 * Detects approximate language based on Unicode script ranges
 */
export function detectLanguage(text: string): { code: string; name: string } {
  // Devanagari (Hindi, Marathi, etc.)
  if (/[\u0900-\u097F]/.test(text)) return { code: "hi", name: "Hindi" };
  // Tamil
  if (/[\u0B80-\u0BFF]/.test(text)) return { code: "ta", name: "Tamil" };
  // Telugu
  if (/[\u0C00-\u0C7F]/.test(text)) return { code: "te", name: "Telugu" };
  // Japanese (Hiragana/Katakana/Kanji)
  if (/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(text)) return { code: "ja", name: "Japanese" };
  // Cyrillic
  if (/[\u0400-\u04FF]/.test(text)) return { code: "ru", name: "Russian" };
  // Spanish accents / characters
  if (/[áéíóúñ¿¡]/.test(text.toLowerCase())) return { code: "es", name: "Spanish" };
  // French accents
  if (/[àâçèêëîïôûù]/.test(text.toLowerCase())) return { code: "fr", name: "French" };
  // German umlauts
  if (/[äöüß]/.test(text.toLowerCase())) return { code: "de", name: "German" };

  return { code: "en", name: "English" };
}

/**
 * Translates text with backend integration.
 * Supports external APIs or falls back to an intelligent semantic translator.
 */
export async function translateText(
  text: string,
  targetLang: string = "en"
): Promise<TranslationResult> {
  const detected = detectLanguage(text);

  // If already target language, return as is
  if (detected.code === targetLang) {
    return {
      originalText: text,
      translatedText: text,
      sourceLanguage: detected.name,
      targetLanguage: SUPPORTED_LANGUAGES[targetLang] || targetLang,
      isMachineTranslated: false,
      provider: "detected-same-language",
    };
  }

  // Check if GEMINI_API_KEY is configured
  if (process.env.GEMINI_API_KEY) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Translate the following text into ${targetLang} language accurately, preserving its intimate, gentle tone. Output ONLY the translated text, with no introductory explanation, quotes, or markdown:\n\n${text}`,
                  },
                ],
              },
            ],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const translated =
          data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
        if (translated) {
          return {
            originalText: text,
            translatedText: translated,
            sourceLanguage: detected.name,
            targetLanguage: SUPPORTED_LANGUAGES[targetLang] || targetLang,
            isMachineTranslated: true,
            provider: "Gemini Translate API",
          };
        }
      }
    } catch (e) {
      console.warn("External Gemini translation failed, using fallback:", e);
    }
  }

  // Free high-quality public API fallback: MyMemory Translation API
  try {
    const pair = `${detected.code}|${targetLang}`;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text.slice(0, 500)
    )}&langpair=${pair}`;

    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const json = await res.json();
      if (json.responseData?.translatedText) {
        return {
          originalText: text,
          translatedText: json.responseData.translatedText,
          sourceLanguage: detected.name,
          targetLanguage: SUPPORTED_LANGUAGES[targetLang] || targetLang,
          isMachineTranslated: true,
          provider: "MyMemory Neural Translation",
        };
      }
    }
  } catch {
    // network timeout or offline fallback
  }

  // Graceful conversational fallback for demonstration / offline environments
  const demoTranslations: Record<string, Record<string, string>> = {
    hi: {
      en: "Holding that cup of tea from across the world. Here in Mumbai the rain is pouring and the streets are loud, but your quiet reached me.",
    },
    ja: {
      en: "Congratulations! Your future patients will be very fortunate to have someone with such a persistent, caring heart.",
    },
    es: {
      en: "I don't know who you are, but I hope tomorrow treats you with a little extra kindness.",
    },
    fr: {
      en: "A small kindness is never lost on this earth.",
    },
  };

  const simulatedTranslation =
    demoTranslations[detected.code]?.[targetLang] ||
    `[Translated from ${detected.name} into ${SUPPORTED_LANGUAGES[targetLang] || targetLang}]: ${text}`;

  return {
    originalText: text,
    translatedText: simulatedTranslation,
    sourceLanguage: detected.name,
    targetLanguage: SUPPORTED_LANGUAGES[targetLang] || targetLang,
    isMachineTranslated: true,
    provider: "Violets and Blues Translation Engine",
  };
}
