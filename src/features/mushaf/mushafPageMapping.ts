import mushaf15 from "../../data/quran/mushaf/indopak-15.json";
import mushaf16 from "../../data/quran/mushaf/indopak-16.json";
import type { MushafFormatId } from "./mushafSources";

export type MushafReadingMode = "surah" | "parah";

type MushafPageMapping = {
  totalPages: number;
  surahs: Record<string, number>;
  parahs: Record<string, number>;
};

const mappings: Partial<Record<MushafFormatId, MushafPageMapping>> = {
  "indopak-15": mushaf15,
  "indopak-16": mushaf16,
};

export function getMushafStartPage(
  format: MushafFormatId,
  mode: MushafReadingMode,
  number: number,
): number | null {
  const mapping = mappings[format];

  if (!mapping || !Number.isInteger(number)) {
    return null;
  }

  const maxNumber = mode === "surah" ? 114 : 30;

  if (number < 1 || number > maxNumber) {
    return null;
  }

  const pages = mode === "surah" ? mapping.surahs : mapping.parahs;

  const page = pages[String(number)];

  if (!Number.isInteger(page) || page < 1 || page > mapping.totalPages) {
    return null;
  }

  return page;
}

export function hasMushafPageMapping(format: MushafFormatId): boolean {
  return mappings[format] !== undefined;
}
export function getMushafContextNumber(
  format: MushafFormatId,
  mode: MushafReadingMode,
  page: number,
  preferredNumber?: number,
): number | null {
  const mapping = mappings[format];

  if (
    !mapping ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > mapping.totalPages
  ) {
    return null;
  }

  const pages = mode === "surah" ? mapping.surahs : mapping.parahs;

  const entries = Object.entries(pages)
    .map(([number, startPage]) => ({
      number: Number(number),
      startPage,
    }))
    .sort((a, b) => a.number - b.number);

  const matchingEntries = entries.filter((entry) => entry.startPage <= page);

  const latest = matchingEntries.at(-1);

  if (!latest) {
    return null;
  }

  if (
    preferredNumber !== undefined &&
    pages[String(preferredNumber)] === latest.startPage &&
    latest.startPage === page
  ) {
    return preferredNumber;
  }

  return latest.number;
}
