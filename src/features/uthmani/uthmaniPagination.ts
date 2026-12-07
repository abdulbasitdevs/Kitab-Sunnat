// ==========================================
// UTHMANI QURAN PAGINATION
// ==========================================

export const LINES_PER_PAGE = 16;

export type UthmaniWord = {
  text: string;
  ayahId: number;
  surahId: number;
};

export type UthmaniLine = {
  text: string;
  firstAyahId: number;
  lastAyahId: number;
  firstSurahId: number;
  lastSurahId: number;
};

export type UthmaniTextMeasurer = (text: string) => number | Promise<number>;

// ==========================================
// BUILD MEASURED ARABIC LINES
// ==========================================

export async function buildUthmaniLines(
  words: readonly UthmaniWord[],
  availableWidth: number,
  measureText: UthmaniTextMeasurer,
): Promise<UthmaniLine[]> {
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) {
    throw new Error("Invalid Quran reading width.");
  }

  const lines: UthmaniLine[] = [];

  let currentWords: UthmaniWord[] = [];

  const finishLine = () => {
    if (currentWords.length === 0) return;

    const first = currentWords[0];

    const last = currentWords[currentWords.length - 1];

    lines.push({
      text: currentWords.map((word) => word.text).join(" "),

      firstAyahId: first.ayahId,
      lastAyahId: last.ayahId,
      firstSurahId: first.surahId,
      lastSurahId: last.surahId,
    });

    currentWords = [];
  };

  const measure = async (text: string) => {
    const width = await measureText(text);

    if (!Number.isFinite(width) || width < 0) {
      throw new Error("Invalid Arabic text measurement.");
    }

    return width;
  };

  for (const word of words) {
    if (!word.text.trim()) {
      throw new Error("Empty Quran word.");
    }

    const candidate = [
      ...currentWords.map((item) => item.text),
      word.text,
    ].join(" ");

    const candidateWidth = await measure(candidate);

    if (candidateWidth <= availableWidth) {
      currentWords.push(word);
      continue;
    }

    finishLine();

    const wordWidth = await measure(word.text);

    if (wordWidth > availableWidth) {
      throw new Error("Quran word exceeds the available reading width.");
    }

    currentWords.push(word);
  }

  finishLine();

  // Verify that no word or character was lost.

  const expectedText = words.map((word) => word.text).join(" ");

  const paginatedText = lines.map((line) => line.text).join(" ");

  if (expectedText !== paginatedText) {
    throw new Error("Quran pagination integrity failed.");
  }

  return lines;
}
