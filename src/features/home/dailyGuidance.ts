import {
  getAyah,
  getSurahById,
  getTranslationByAyahId,
} from "../../database/repositories/quranRepository";

import { DEFAULT_TRANSLATION_ID } from "../quran/readerSources";

// ==========================================
// DAILY GUIDANCE TYPES
// ==========================================

export type DailyGuidance = {
  dateKey: string;
  ayahId: number;
  surahId: number;
  ayahNumber: number;
  surahName: string;
  surahNameArabic: string;
  arabicText: string;
  translation: string;
  translationId: string;
};

type AyahReference = {
  surahId: number;
  ayahNumber: number;
};

// ==========================================
// INITIAL DAILY GUIDANCE REFERENCES
// ==========================================

// Only Quran references are stored here.
// Original Arabic and translations are
// retrieved directly from SQLite.
//
// Review the selection in context before
// approving it for public release.

const DAILY_GUIDANCE_AYAH_REFERENCES: readonly AyahReference[] = [
  { surahId: 94, ayahNumber: 5 },
  { surahId: 2, ayahNumber: 152 },
  { surahId: 55, ayahNumber: 60 },
  { surahId: 13, ayahNumber: 28 },
  { surahId: 3, ayahNumber: 8 },
  { surahId: 25, ayahNumber: 74 },
  { surahId: 20, ayahNumber: 114 },
  { surahId: 17, ayahNumber: 24 },
  { surahId: 16, ayahNumber: 90 },
  { surahId: 31, ayahNumber: 17 },
];

// ==========================================
// LOCAL DATE KEY
// ==========================================

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ==========================================
// DAILY AYAH SELECTION
// ==========================================

// Deterministic daily rotation.
// Same local date always selects the same
// Ayah without internet or AsyncStorage.

function getDailyAyahReference(date: Date): AyahReference {
  const localDay = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const dayNumber = Math.floor(localDay / 86_400_000);

  const totalReferences = DAILY_GUIDANCE_AYAH_REFERENCES.length;

  const index =
    ((dayNumber % totalReferences) + totalReferences) % totalReferences;

  return DAILY_GUIDANCE_AYAH_REFERENCES[index];
}

// ==========================================
// RETRIEVE DAILY GUIDANCE FROM SQLITE
// ==========================================

export async function getDailyGuidance(
  date: Date = new Date(),
): Promise<DailyGuidance> {
  const reference = getDailyAyahReference(date);

  const [ayah, surah] = await Promise.all([
    getAyah(reference.surahId, reference.ayahNumber),

    getSurahById(reference.surahId),
  ]);

  if (!ayah || !surah) {
    throw new Error("Daily Guidance Ayah could not be loaded.");
  }

  if (
    ayah.surah_id !== reference.surahId ||
    ayah.ayah_number !== reference.ayahNumber
  ) {
    throw new Error("Daily Guidance Ayah reference mismatch.");
  }

  const translation = await getTranslationByAyahId(
    ayah.id,
    DEFAULT_TRANSLATION_ID,
  );

  if (!ayah.text_arabic.trim()) {
    throw new Error("Daily Guidance Arabic text is missing.");
  }

  if (!translation?.text_translation?.trim()) {
    throw new Error("Daily Guidance translation is unavailable.");
  }

  return {
    dateKey: getLocalDateKey(date),

    ayahId: ayah.id,

    surahId: ayah.surah_id,

    ayahNumber: ayah.ayah_number,

    surahName: surah.name_english,

    surahNameArabic: surah.name_arabic,

    arabicText: ayah.text_arabic,

    translation: translation.text_translation,

    translationId: DEFAULT_TRANSLATION_ID,
  };
}
