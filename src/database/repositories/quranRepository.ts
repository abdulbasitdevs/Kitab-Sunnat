import { getQuranDatabase } from "../quranConnection";

// Quran Surah type
export type QuranSurah = {
  id: number;
  name_arabic: string;
  name_english: string;
  meaning_english: string;
  revelation_type: "meccan" | "medinan";
  total_ayahs: number;
};

// Quran Ayah type
export type QuranAyah = {
  id: number;
  surah_id: number;
  ayah_number: number;
  text_arabic: string;
};

// Quran source metadata type
export type QuranMetadata = {
  key: string;
  value: string;
};

// Validate Surah number
function validateSurahId(surahId: number): void {
  if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114) {
    throw new Error("Invalid Surah number.");
  }
}

// Validate global Ayah ID
function validateAyahId(ayahId: number): void {
  if (!Number.isInteger(ayahId) || ayahId < 1 || ayahId > 6236) {
    throw new Error("Invalid Ayah ID.");
  }
}

// Get all 114 Surahs
export async function getAllSurahs(): Promise<QuranSurah[]> {
  const db = await getQuranDatabase();

  return db.getAllAsync<QuranSurah>(`
    SELECT
      id,
      name_arabic,
      name_english,
      meaning_english,
      revelation_type,
      total_ayahs
    FROM surahs
    ORDER BY id ASC;
  `);
}

// Get a specific Surah
export async function getSurahById(
  surahId: number,
): Promise<QuranSurah | null> {
  validateSurahId(surahId);

  const db = await getQuranDatabase();

  return db.getFirstAsync<QuranSurah>(
    `
      SELECT *
      FROM surahs
      WHERE id = ?;
    `,
    surahId,
  );
}

// Get all Ayahs of a selected Surah
export async function getAyahsBySurah(surahId: number): Promise<QuranAyah[]> {
  validateSurahId(surahId);

  const db = await getQuranDatabase();

  return db.getAllAsync<QuranAyah>(
    `
      SELECT
        id,
        surah_id,
        ayah_number,
        text_arabic
      FROM ayahs
      WHERE surah_id = ?
      ORDER BY ayah_number ASC;
    `,
    surahId,
  );
}

// Get a specific Ayah
export async function getAyah(
  surahId: number,
  ayahNumber: number,
): Promise<QuranAyah | null> {
  validateSurahId(surahId);

  if (!Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > 286) {
    throw new Error("Invalid Ayah number.");
  }

  const db = await getQuranDatabase();

  return db.getFirstAsync<QuranAyah>(
    `
      SELECT *
      FROM ayahs
      WHERE surah_id = ?
        AND ayah_number = ?;
    `,
    surahId,
    ayahNumber,
  );
}

// Get Ayah by global database ID
export async function getAyahById(ayahId: number): Promise<QuranAyah | null> {
  validateAyahId(ayahId);

  const db = await getQuranDatabase();

  return db.getFirstAsync<QuranAyah>(
    `
      SELECT *
      FROM ayahs
      WHERE id = ?;
    `,
    ayahId,
  );
}

// Get a range of Ayahs
export async function getAyahsByRange(
  startAyahId: number,
  endAyahId: number,
): Promise<QuranAyah[]> {
  validateAyahId(startAyahId);
  validateAyahId(endAyahId);

  if (startAyahId > endAyahId) {
    throw new Error("Invalid Ayah range.");
  }

  const db = await getQuranDatabase();

  return db.getAllAsync<QuranAyah>(
    `
      SELECT *
      FROM ayahs
      WHERE id BETWEEN ? AND ?
      ORDER BY id ASC;
    `,
    startAyahId,
    endAyahId,
  );
}

// Search original Arabic Quranic text
export async function searchQuran(
  query: string,
  limit = 100,
  offset = 0,
): Promise<QuranAyah[]> {
  const searchText = query.trim();

  if (!searchText) {
    return [];
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
    throw new Error("Invalid search limit.");
  }

  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error("Invalid search offset.");
  }

  const db = await getQuranDatabase();

  return db.getAllAsync<QuranAyah>(
    `
      SELECT *
      FROM ayahs
      WHERE instr(text_arabic, ?) > 0
      ORDER BY id ASC
      LIMIT ? OFFSET ?;
    `,
    searchText,
    limit,
    offset,
  );
}

// Get Quran source and copyright information
export async function getQuranMetadata(): Promise<Record<string, string>> {
  const db = await getQuranDatabase();

  const rows = await db.getAllAsync<QuranMetadata>(`
    SELECT key, value
    FROM dataset_metadata;
  `);

  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

// Get total number of Surahs
export async function getSurahCount(): Promise<number> {
  const db = await getQuranDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>("SELECT COUNT(*) AS total FROM surahs;");

  return result?.total ?? 0;
}

// Get total number of Ayahs
export async function getAyahCount(): Promise<number> {
  const db = await getQuranDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>("SELECT COUNT(*) AS total FROM ayahs;");

  return result?.total ?? 0;
}
// Quran Parah type
export type QuranJuz = {
  id: number;
  start_surah_id: number;
  start_ayah_number: number;
  start_ayah_id: number;
  end_surah_id: number;
  end_ayah_number: number;
  end_ayah_id: number;
  total_ayahs: number;
};

// Validate Parah number
function validateJuzId(juzId: number): void {
  if (!Number.isInteger(juzId) || juzId < 1 || juzId > 30) {
    throw new Error("Invalid Parah number.");
  }
}

// Get all 30 Parahs
export async function getAllJuzs(): Promise<QuranJuz[]> {
  const db = await getQuranDatabase();

  return db.getAllAsync<QuranJuz>(`
    SELECT *
    FROM juz
    ORDER BY id ASC;
  `);
}

// Get a specific Parah
export async function getJuzById(juzId: number): Promise<QuranJuz | null> {
  validateJuzId(juzId);

  const db = await getQuranDatabase();

  return db.getFirstAsync<QuranJuz>(
    `
      SELECT *
      FROM juz
      WHERE id = ?;
    `,
    juzId,
  );
}

// Get all Ayahs of a selected Parah
export async function getAyahsByJuz(juzId: number): Promise<QuranAyah[]> {
  validateJuzId(juzId);

  const juz = await getJuzById(juzId);

  if (!juz) {
    throw new Error("Parah could not be found.");
  }

  const ayahs = await getAyahsByRange(juz.start_ayah_id, juz.end_ayah_id);

  if (ayahs.length !== juz.total_ayahs) {
    throw new Error("Parah content is incomplete.");
  }

  return ayahs;
}

// Get total number of Parahs
export async function getJuzCount(): Promise<number> {
  const db = await getQuranDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>("SELECT COUNT(*) AS total FROM juz;");

  return result?.total ?? 0;
}

// Find the Parah containing a specific Ayah
export async function getJuzByAyahId(ayahId: number): Promise<QuranJuz | null> {
  validateAyahId(ayahId);

  const db = await getQuranDatabase();

  return db.getFirstAsync<QuranJuz>(
    `
      SELECT *
      FROM juz
      WHERE ? BETWEEN start_ayah_id AND end_ayah_id;
    `,
    ayahId,
  );
}
// ============================================
// QURAN TRANSLATIONS
// ============================================

// Quran translation source type
export type QuranTranslationSource = {
  id: string;
  language: string;
  translator_name: string;
  translator_name_urdu: string;
  edition: string;
  source_provider: string;
  source_url: string;
  original_edition_verified: number;
  redistribution_verified: number;
  approved_for_public_release: number;
};

// Individual Quran translation type
export type QuranTranslation = {
  source_id: string;
  ayah_id: number;
  text_translation: string;
};

// Validate translation source ID
function validateTranslationSourceId(sourceId: string): void {
  if (typeof sourceId !== "string" || !/^[a-z][a-z0-9_]*$/.test(sourceId)) {
    throw new Error("Invalid translation source ID.");
  }
}

// Check whether translation tables exist
async function hasTranslationTables(): Promise<boolean> {
  const db = await getQuranDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>(`
    SELECT COUNT(*) AS total
    FROM sqlite_master
    WHERE type = 'table'
      AND name IN (
        'translation_sources',
        'ayah_translations'
      );
  `);

  return result?.total === 2;
}

// Get all available translation sources
export async function getAvailableTranslationSources(
  language?: string,
): Promise<QuranTranslationSource[]> {
  if (!(await hasTranslationTables())) {
    return [];
  }

  const db = await getQuranDatabase();

  const allowDevelopmentContent = __DEV__ ? 1 : 0;

  return db.getAllAsync<QuranTranslationSource>(
    `
      SELECT
        id,
        language,
        translator_name,
        translator_name_urdu,
        edition,
        source_provider,
        source_url,
        original_edition_verified,
        redistribution_verified,
        approved_for_public_release
      FROM translation_sources
      WHERE (? IS NULL OR language = ?)
        AND (
          ? = 1 OR (
            approved_for_public_release = 1
            AND redistribution_verified = 1
            AND original_edition_verified = 1
          )
        )
      ORDER BY translator_name ASC;
    `,
    language ?? null,
    language ?? null,
    allowDevelopmentContent,
  );
}

// Get a specific translation source
export async function getTranslationSourceById(
  sourceId: string,
): Promise<QuranTranslationSource | null> {
  validateTranslationSourceId(sourceId);

  const sources = await getAvailableTranslationSources();

  return sources.find((source) => source.id === sourceId) ?? null;
}

// Check whether a translation source is available
export async function isTranslationSourceAvailable(
  sourceId: string,
): Promise<boolean> {
  const source = await getTranslationSourceById(sourceId);

  return source !== null;
}

// Get translation for a single Ayah
export async function getTranslationByAyahId(
  ayahId: number,
  sourceId: string,
): Promise<QuranTranslation | null> {
  validateAyahId(ayahId);
  validateTranslationSourceId(sourceId);

  if (!(await isTranslationSourceAvailable(sourceId))) {
    return null;
  }

  const db = await getQuranDatabase();

  return db.getFirstAsync<QuranTranslation>(
    `
      SELECT
        source_id,
        ayah_id,
        text_translation
      FROM ayah_translations
      WHERE ayah_id = ?
        AND source_id = ?;
    `,
    ayahId,
    sourceId,
  );
}

// Get translations for all Ayahs in a Surah
export async function getTranslationsBySurah(
  surahId: number,
  sourceId: string,
): Promise<QuranTranslation[]> {
  validateSurahId(surahId);
  validateTranslationSourceId(sourceId);

  if (!(await isTranslationSourceAvailable(sourceId))) {
    return [];
  }

  const db = await getQuranDatabase();

  return db.getAllAsync<QuranTranslation>(
    `
      SELECT
        t.source_id,
        t.ayah_id,
        t.text_translation
      FROM ayah_translations AS t
      INNER JOIN ayahs AS a
        ON a.id = t.ayah_id
      WHERE a.surah_id = ?
        AND t.source_id = ?
      ORDER BY t.ayah_id ASC;
    `,
    surahId,
    sourceId,
  );
}

// Get translations for a range of Ayahs
export async function getTranslationsByRange(
  startAyahId: number,
  endAyahId: number,
  sourceId: string,
): Promise<QuranTranslation[]> {
  validateAyahId(startAyahId);
  validateAyahId(endAyahId);
  validateTranslationSourceId(sourceId);

  if (startAyahId > endAyahId) {
    throw new Error("Invalid translation Ayah range.");
  }

  if (!(await isTranslationSourceAvailable(sourceId))) {
    return [];
  }

  const db = await getQuranDatabase();

  return db.getAllAsync<QuranTranslation>(
    `
      SELECT
        source_id,
        ayah_id,
        text_translation
      FROM ayah_translations
      WHERE source_id = ?
        AND ayah_id BETWEEN ? AND ?
      ORDER BY ayah_id ASC;
    `,
    sourceId,
    startAyahId,
    endAyahId,
  );
}

// Get translations for all Ayahs in a Parah
export async function getTranslationsByJuz(
  juzId: number,
  sourceId: string,
): Promise<QuranTranslation[]> {
  validateJuzId(juzId);
  validateTranslationSourceId(sourceId);

  const juz = await getJuzById(juzId);

  if (!juz) {
    throw new Error("Parah could not be found.");
  }

  return getTranslationsByRange(juz.start_ayah_id, juz.end_ayah_id, sourceId);
}

// Get total translation count for a source
export async function getTranslationCount(sourceId: string): Promise<number> {
  validateTranslationSourceId(sourceId);

  if (!(await isTranslationSourceAvailable(sourceId))) {
    return 0;
  }

  const db = await getQuranDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>(
    `
      SELECT COUNT(*) AS total
      FROM ayah_translations
      WHERE source_id = ?;
    `,
    sourceId,
  );

  return result?.total ?? 0;
}

// Convert translation records into an Ayah lookup map
export function createTranslationMap(
  translations: QuranTranslation[],
): Record<number, string> {
  return Object.fromEntries(
    translations.map((translation) => [
      translation.ayah_id,
      translation.text_translation,
    ]),
  );
}
