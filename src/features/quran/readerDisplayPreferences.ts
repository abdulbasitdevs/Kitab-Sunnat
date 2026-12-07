// ============================================
// READER DISPLAY PREFERENCES
// ============================================

export type ReaderDisplayPreferences = {
  showArabic: boolean;
  showTranslation: boolean;
  arabicFontSize: number;
  translationFontSize: number;
  tafseerFontSize: number;
};

// ============================================
// FONT SIZE KEYS
// ============================================

export type ReaderFontSizeKey =
  | "arabicFontSize"
  | "translationFontSize"
  | "tafseerFontSize";

// ============================================
// ORIGINAL DEFAULT SETTINGS
// ============================================

export const DEFAULT_READER_DISPLAY_PREFERENCES: Readonly<ReaderDisplayPreferences> =
  Object.freeze({
    showArabic: true,
    showTranslation: true,

    arabicFontSize: 30,
    translationFontSize: 18,
    tafseerFontSize: 17,
  });

// ============================================
// FONT SIZE LIMITS
// ============================================

export const READER_FONT_SIZE_LIMITS = {
  arabicFontSize: {
    min: 20,
    max: 48,
    step: 1,
  },

  translationFontSize: {
    min: 12,
    max: 34,
    step: 1,
  },

  tafseerFontSize: {
    min: 12,
    max: 34,
    step: 1,
  },
} as const;

// ============================================
// VALIDATE FONT SIZE
// ============================================

export function normalizeReaderFontSize(
  key: ReaderFontSizeKey,
  value: number,
): number {
  const limits = READER_FONT_SIZE_LIMITS[key];

  if (!Number.isFinite(value)) {
    return DEFAULT_READER_DISPLAY_PREFERENCES[key];
  }

  return Math.min(limits.max, Math.max(limits.min, Math.round(value)));
}

// ============================================
// DYNAMIC FONT SIZE AND LINE HEIGHT
// ============================================

export function scaleReaderText(
  originalFontSize: number,
  originalLineHeight: number,
  selectedFontSize: number,
  defaultFontSize: number,
) {
  const scale = selectedFontSize / defaultFontSize;

  return {
    fontSize: Math.round(originalFontSize * scale),

    lineHeight: Math.round(originalLineHeight * scale),
  };
}
