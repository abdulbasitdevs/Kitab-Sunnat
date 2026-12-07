import type { QuranAyah } from "../../database/repositories/quranRepository";

import type { UthmaniWord } from "./uthmaniPagination";

// ==========================================
// ARABIC AYAH NUMBERS
// ==========================================

export function toArabicNumber(value: number): string {
  return String(value).replace(
    /[0-9]/g,
    (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)],
  );
}

// ==========================================
// BISMILLAH HANDLING
// ==========================================

export function shouldShowOpeningBismillah(ayah: QuranAyah): boolean {
  return ayah.ayah_number === 1 && ayah.surah_id !== 1 && ayah.surah_id !== 9;
}

function normalizeOpeningWord(word: string): string {
  return word
    .normalize("NFC")
    .replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/\u0671/g, "\u0627");
}

export function prepareAyahText(
  ayah: QuranAyah,
  bismillah: string,
): {
  text: string;
  openingBismillah: string | null;
} {
  const originalText = ayah.text_arabic;

  if (!shouldShowOpeningBismillah(ayah)) {
    return {
      text: originalText,
      openingBismillah: null,
    };
  }

  const openingWords = bismillah.trim().split(/\s+/u);

  const prefix = originalText.trimStart().match(/^(\S+\s+){4}/u)?.[0];

  if (openingWords.length === 4 && prefix) {
    const prefixWords = prefix.trim().split(/\s+/u);

    const matches = openingWords.every(
      (word, index) =>
        normalizeOpeningWord(word) === normalizeOpeningWord(prefixWords[index]),
    );

    if (matches) {
      const remainingText = originalText.trimStart().slice(prefix.length);

      if (remainingText.trim()) {
        return {
          text: remainingText,
          openingBismillah: prefix.trim(),
        };
      }
    }
  }

  return {
    text: originalText,
    openingBismillah: bismillah,
  };
}

// ==========================================
// PREPARE QURAN WORDS FOR PAGINATION
// ==========================================

export function prepareUthmaniWords(
  ayah: QuranAyah,
  bismillah: string,
): UthmaniWord[] {
  const prepared = prepareAyahText(ayah, bismillah);

  const words = prepared.text.trim().split(/\s+/u).filter(Boolean);

  if (words.length === 0) {
    throw new Error(`Empty Quran text at ayah ${ayah.id}.`);
  }

  // Verify original Arabic characters are preserved.

  const expectedText = prepared.text.trim().replace(/\s+/gu, " ");

  if (words.join(" ") !== expectedText) {
    throw new Error(`Quran text integrity failed at ayah ${ayah.id}.`);
  }

  const result: UthmaniWord[] = words.map((word) => ({
    text: word,
    ayahId: ayah.id,
    surahId: ayah.surah_id,
  }));

  // Keep the Ayah ending marker with its last word.

  const lastIndex = result.length - 1;

  result[lastIndex] = {
    ...result[lastIndex],
    text: result[lastIndex].text + "\u00A0۝" + toArabicNumber(ayah.ayah_number),
  };

  return result;
}
