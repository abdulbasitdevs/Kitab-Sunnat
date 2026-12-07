import type { QuranAyah } from "../../database/repositories/quranRepository";

import {
  buildUthmaniLines,
  LINES_PER_PAGE,
  type UthmaniLine,
  type UthmaniTextMeasurer,
} from "./uthmaniPagination";

import { prepareAyahText, prepareUthmaniWords } from "./uthmaniTextPreparation";

// ==========================================
// PAGE LAYOUT TYPES
// ==========================================

export type UthmaniPageBlock =
  | {
      type: "surah-heading";
      surahId: number;
    }
  | {
      type: "bismillah";
      text: string;
    }
  | {
      type: "line";
      line: UthmaniLine;
    };

export type UthmaniLayoutPage = {
  number: number;
  blocks: UthmaniPageBlock[];
  lineCount: number;
  firstAyahId: number;
  lastAyahId: number;
  firstSurahId: number;
  lastSurahId: number;
  isOpeningPage: boolean;
};

// ==========================================
// GENERATE MUSHAF PAGE LAYOUT
// ==========================================

export async function buildUthmaniPageLayout(
  ayahs: readonly QuranAyah[],
  bismillah: string,
  availableWidth: number,
  measureText: UthmaniTextMeasurer,
): Promise<UthmaniLayoutPage[]> {
  const pages: UthmaniLayoutPage[] = [];

  let blocks: UthmaniPageBlock[] = [];

  let currentLines: UthmaniLine[] = [];

  let isOpeningPage = false;

  function finishPage() {
    if (currentLines.length === 0) return;

    const first = currentLines[0];

    const last = currentLines[currentLines.length - 1];

    pages.push({
      number: pages.length + 1,
      blocks: [...blocks],
      lineCount: currentLines.length,
      firstAyahId: first.firstAyahId,
      lastAyahId: last.lastAyahId,
      firstSurahId: first.firstSurahId,
      lastSurahId: last.lastSurahId,
      isOpeningPage,
    });

    blocks = [];
    currentLines = [];
    isOpeningPage = false;
  }

  // Group consecutive Ayahs by Surah.

  const groups: QuranAyah[][] = [];

  for (const ayah of ayahs) {
    const group = groups[groups.length - 1];

    if (group?.[0]?.surah_id === ayah.surah_id) {
      group.push(ayah);
    } else {
      groups.push([ayah]);
    }
  }

  let totalMeasuredLines = 0;

  // Prepare each Surah.

  for (const group of groups) {
    const firstAyah = group[0];

    const startsAtFirstAyah = firstAyah.ayah_number === 1;

    const words = group.flatMap((ayah) => prepareUthmaniWords(ayah, bismillah));

    const lines = await buildUthmaniLines(words, availableWidth, measureText);

    if (lines.length === 0) {
      throw new Error(
        `No Quran lines generated for Surah ${firstAyah.surah_id}.`,
      );
    }

    totalMeasuredLines += lines.length;

    // Surah Fatiha uses its own opening page.

    if (firstAyah.surah_id === 1 && startsAtFirstAyah) {
      finishPage();

      isOpeningPage = true;
    }

    // Add heading and opening Bismillah.

    if (startsAtFirstAyah) {
      if (currentLines.length >= LINES_PER_PAGE) {
        finishPage();
      }

      blocks.push({
        type: "surah-heading",
        surahId: firstAyah.surah_id,
      });

      const prepared = prepareAyahText(firstAyah, bismillah);

      if (prepared.openingBismillah) {
        blocks.push({
          type: "bismillah",
          text: prepared.openingBismillah,
        });
      }
    }

    // Add actual measured Quran lines.

    for (const line of lines) {
      if (currentLines.length >= LINES_PER_PAGE) {
        finishPage();
      }

      blocks.push({
        type: "line",
        line,
      });

      currentLines.push(line);
    }

    // Keep Fatiha separate from the next Surah.

    if (firstAyah.surah_id === 1) {
      finishPage();
    }
  }

  finishPage();

  // Verify that every measured line is preserved.

  const totalPageLines = pages.reduce(
    (total, page) => total + page.lineCount,
    0,
  );

  if (totalPageLines !== totalMeasuredLines) {
    throw new Error("Uthmani page layout integrity failed.");
  }

  return pages;
}
