import { inflateSync, strFromU8 } from "fflate";

import { getHadithDatabase } from "../hadithConnection";

// --------------------------------------------------
// HADITH TYPES
// --------------------------------------------------

export type HadithCollection = {
  id: string;
  editionId: string;
  nameArabic: string;
  nameUrdu: string;
  nameEnglish: string;
  displayOrder: number;
};

export type HadithKitab = {
  id: string;
  editionId: string;
  kitabNumber: string | null;
  kitabArabic: string;
  kitabUrdu: string;
  displayOrder: number;
  startHadithNumber: string | null;
  endHadithNumber: string | null;
  hadithCount: number;
};

export type HadithRecord = {
  id: string;
  editionId: string;
  kitabId: string;
  hadithNumber: string | null;
  displayOrder: number;

  arabicWithSanad: string;
  urduReading: string;

  grade: string | null;
  gradeBy: string | null;

  urduTranslationSourceId: string;
  urduTranslatorName: string;
  urduTranslatorNameUrdu: string | null;

  // Backward compatibility with existing Hadith UI.
  urduWithoutSanad: string;
};
// --------------------------------------------------
// DATABASE ROW TYPES
// --------------------------------------------------

type HadithRow = {
  id: string;
  edition_id: string;
  kitab_id: string;
  hadith_number: string | null;
  display_order: number;

  arabic_hex: string;
  arabic_utf8_bytes: number;

  grade: string | null;
  grade_by: string | null;
  muwatta_json: string | null;

  urdu_hex: string | null;
  urdu_utf8_bytes: number | null;

  urdu_translation_source_id: string | null;
  urdu_translator_name: string | null;
  urdu_translator_name_urdu: string | null;
};

// --------------------------------------------------
// PAGINATION
// --------------------------------------------------

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function validatePagination(limit: number, offset: number): void {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    throw new Error("Invalid Hadith page size.");
  }

  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw new Error("Invalid Hadith page offset.");
  }
}

// --------------------------------------------------
// LOSSLESS HADITH DECOMPRESSION
// --------------------------------------------------

function decodeHadithText(value: string, expectedBytes: number): string {
  if (!value || value.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(value)) {
    throw new Error("Invalid compressed Hadith content.");
  }

  const bytes = new Uint8Array(value.length / 2);

  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16);
  }

  const restored = inflateSync(bytes);

  if (restored.length !== expectedBytes) {
    throw new Error("Hadith decompression byte length mismatch.");
  }

  // Preserve a leading BOM even if the runtime
  // UTF-8 decoder normally removes it.

  if (restored[0] === 0xef && restored[1] === 0xbb && restored[2] === 0xbf) {
    const prefixed = new Uint8Array(restored.length + 1);

    prefixed[0] = 65;
    prefixed.set(restored, 1);

    return strFromU8(prefixed).slice(1);
  }

  return strFromU8(restored);
}

// --------------------------------------------------
// MAP HADITH RECORD
// --------------------------------------------------

function mapHadith(row: HadithRow): HadithRecord {
  if (row.edition_id === "muwatta_malik_yahya_iub") {
    const extra = JSON.parse(row.muwatta_json ?? "{}") as {
      missing?: boolean;
      status?: string | null;
      parts?: {
        partNumber: string;
        arabicWithSanad?: string | null;
        urduWithoutSanad?: string | null;
      }[];
    };

    const missing = extra.missing === true;

    const arabic: string[] = [];
    const urdu: string[] = [];

    if (missing) {
      arabic.push(extra.status ?? "زیرِ تحقیق");
      urdu.push(extra.status ?? "زیرِ تحقیق");
    } else {
      arabic.push(
        decodeHadithText(
          row.arabic_hex,
          row.arabic_utf8_bytes,
        ),
      );

      if (
        row.urdu_hex !== null &&
        row.urdu_utf8_bytes !== null
      ) {
        urdu.push(
          decodeHadithText(
            row.urdu_hex,
            row.urdu_utf8_bytes,
          ),
        );
      } else {
        urdu.push("اردو ترجمہ دستیاب نہیں");
      }

      for (const part of extra.parts ?? []) {
        const label = "[" + part.partNumber + "]";

        if (part.arabicWithSanad) {
          arabic.push(
            label + "\n" + part.arabicWithSanad,
          );
        }

        if (part.urduWithoutSanad) {
          urdu.push(
            label + "\n" + part.urduWithoutSanad,
          );
        }
      }
    }

    const urduReading = urdu.join("\n\n");

    return {
      id: row.id,
      editionId: row.edition_id,
      kitabId: row.kitab_id,
      hadithNumber: row.hadith_number,
      displayOrder: row.display_order,

      arabicWithSanad: arabic.join("\n\n"),

      urduReading,
      urduWithoutSanad: urduReading,

      grade: row.grade,
      gradeBy: row.grade_by,

      urduTranslationSourceId:
        row.urdu_translation_source_id ?? "",

      urduTranslatorName:
        row.urdu_translator_name ?? "",

      urduTranslatorNameUrdu:
        row.urdu_translator_name_urdu,
    };
  }

  if (row.urdu_hex === null || row.urdu_utf8_bytes === null) {
    throw new Error(`Urdu translation missing: ${row.id}`);
  }

  if (!row.urdu_translation_source_id || !row.urdu_translator_name) {
    throw new Error(`Urdu translator attribution missing: ${row.id}`);
  }

  const urduReading = decodeHadithText(row.urdu_hex, row.urdu_utf8_bytes);

  return {
    id: row.id,

    editionId: row.edition_id,

    kitabId: row.kitab_id,

    hadithNumber: row.hadith_number,

    displayOrder: row.display_order,

    arabicWithSanad: decodeHadithText(row.arabic_hex, row.arabic_utf8_bytes),

    urduReading,

    grade: row.grade,
    gradeBy: row.grade_by,

    urduTranslationSourceId: row.urdu_translation_source_id,

    urduTranslatorName: row.urdu_translator_name,

    urduTranslatorNameUrdu: row.urdu_translator_name_urdu,

    // Preserve compatibility with existing UI.
    urduWithoutSanad: urduReading,
  };
}

// --------------------------------------------------
// COMMON HADITH QUERY
// --------------------------------------------------

const HADITH_SELECT = `
  SELECT
    h.id,
    h.edition_id,
    h.kitab_id,
    h.hadith_number,
    h.display_order,

    h.grade,
    h.grade_by,
    h.muwatta_json,

    HEX(h.arabic_with_sanad)
      AS arabic_hex,

    h.arabic_utf8_bytes,

    CASE
      WHEN t.translation_text IS NULL THEN NULL
      ELSE HEX(t.translation_text)
    END AS urdu_hex,

    t.translation_utf8_bytes
      AS urdu_utf8_bytes,

    ts.id
      AS urdu_translation_source_id,

    ts.translator_name
      AS urdu_translator_name,

    ts.translator_name_urdu
      AS urdu_translator_name_urdu

  FROM hadith_records AS h

  LEFT JOIN hadith_translations AS t
    ON t.hadith_id = h.id
    AND t.edition_id = h.edition_id
    AND t.translation_source_id = (
      SELECT s.id
      FROM hadith_translation_sources AS s

      WHERE s.edition_id = h.edition_id
        AND s.language_code = 'ur'

        AND EXISTS (
          SELECT 1
          FROM hadith_translations AS available
          WHERE available.hadith_id = h.id
            AND available.edition_id = h.edition_id
            AND available.translation_source_id = s.id
        )

      ORDER BY
        CASE
          WHEN json_extract(
            s.metadata_json,
            '$.default'
          ) = 1 THEN 0
          ELSE 1
        END,

        s.display_order ASC,
        s.id ASC

      LIMIT 1
    )

  LEFT JOIN hadith_translation_sources AS ts
    ON ts.id = t.translation_source_id
    AND ts.edition_id = h.edition_id
`;

// --------------------------------------------------
// GET ALL HADITH COLLECTIONS
// --------------------------------------------------

export async function getHadithCollections(): Promise<HadithCollection[]> {
  const db = await getHadithDatabase();

  return db.getAllAsync<HadithCollection>(`
    SELECT
      c.id,

      e.id AS editionId,

      c.name_arabic AS nameArabic,

      c.name_urdu AS nameUrdu,

      c.name_english AS nameEnglish,

      c.display_order AS displayOrder

    FROM hadith_collections AS c

    JOIN hadith_editions AS e
      ON e.collection_id = c.id

    WHERE e.id = (
      SELECT first_edition.id
      FROM hadith_editions AS first_edition

      WHERE first_edition.collection_id = c.id

      ORDER BY first_edition.display_order ASC

      LIMIT 1
    )

    ORDER BY c.display_order ASC;
  `);
}

// --------------------------------------------------
// GET KITABS BY EDITION
// --------------------------------------------------

export async function getHadithKitabs(
  editionId: string,
): Promise<HadithKitab[]> {
  const db = await getHadithDatabase();

  return db.getAllAsync<HadithKitab>(
    `
      SELECT
        k.id,
        k.edition_id AS editionId,
        k.kitab_number AS kitabNumber,
        k.kitab_arabic AS kitabArabic,
        k.kitab_urdu AS kitabUrdu,
        k.display_order AS displayOrder,
        k.start_hadith_number AS startHadithNumber,
        k.end_hadith_number AS endHadithNumber,

        (
          SELECT COUNT(*)
          FROM hadith_records AS h
          WHERE h.edition_id = k.edition_id
            AND h.kitab_id = k.id
        ) AS hadithCount

      FROM hadith_kitabs AS k
      WHERE k.edition_id = ?
      ORDER BY k.display_order ASC;
    `,
    [editionId],
  );
}

// --------------------------------------------------
// GET HADITHS BY KITAB
// --------------------------------------------------

export async function getHadithsByKitab(
  editionId: string,
  kitabId: string,
  limit = DEFAULT_PAGE_SIZE,
  offset = 0,
): Promise<HadithRecord[]> {
  validatePagination(limit, offset);

  const db = await getHadithDatabase();

  const rows = await db.getAllAsync<HadithRow>(
    `
      ${HADITH_SELECT}

      WHERE h.edition_id = ?
        AND h.kitab_id = ?

      ORDER BY h.display_order ASC

      LIMIT ? OFFSET ?;
    `,
    [editionId, kitabId, limit, offset],
  );

  return rows.map(mapHadith);
}
// --------------------------------------------------
// FILTER BOOKMARK IDS BY EDITION
// --------------------------------------------------

export async function getHadithBookmarkIdsByEdition(
  editionId: string,
  bookmarkIds: readonly string[],
): Promise<string[]> {
  const uniqueIds = [...new Set(bookmarkIds)];

  if (uniqueIds.length === 0) {
    return [];
  }

  const db = await getHadithDatabase();

  const BATCH_SIZE = 400;

  const matchedRecords: {
    id: string;
    displayOrder: number;
  }[] = [];

  for (let offset = 0; offset < uniqueIds.length; offset += BATCH_SIZE) {
    const batch = uniqueIds.slice(offset, offset + BATCH_SIZE);

    const placeholders = batch.map(() => "?").join(", ");

    const rows = await db.getAllAsync<{
      id: string;
      displayOrder: number;
    }>(
      `
        SELECT
          h.id,
          h.display_order AS displayOrder

        FROM hadith_records AS h

        WHERE h.edition_id = ?
          AND h.id IN (${placeholders});
      `,
      [editionId, ...batch],
    );

    matchedRecords.push(...rows);
  }

  matchedRecords.sort(
    (first, second) =>
      first.displayOrder - second.displayOrder ||
      first.id.localeCompare(second.id),
  );

  return matchedRecords.map((item) => item.id);
}

// --------------------------------------------------
// GET BOOKMARKED HADITH RECORDS
// --------------------------------------------------

export async function getBookmarkedHadiths(
  editionId: string,
  bookmarkIds: readonly string[],
  limit = DEFAULT_PAGE_SIZE,
  offset = 0,
): Promise<HadithRecord[]> {
  validatePagination(limit, offset);

  const pageIds = [...new Set(bookmarkIds)].slice(offset, offset + limit);

  if (pageIds.length === 0) {
    return [];
  }

  const db = await getHadithDatabase();

  const placeholders = pageIds.map(() => "?").join(", ");

  const rows = await db.getAllAsync<HadithRow>(
    `
      ${HADITH_SELECT}

      WHERE h.edition_id = ?
        AND h.id IN (${placeholders})

      ORDER BY h.display_order ASC, h.id ASC;
    `,
    [editionId, ...pageIds],
  );

  const records = new Map(rows.map((row) => [row.id, mapHadith(row)]));

  const result: HadithRecord[] = [];

  for (const id of pageIds) {
    const record = records.get(id);

    if (record) {
      result.push(record);
    }
  }

  return result;
}
// --------------------------------------------------
// GET SINGLE HADITH BY ID
// --------------------------------------------------

export async function getHadithById(
  hadithId: string,
): Promise<HadithRecord | null> {
  const db = await getHadithDatabase();

  const row = await db.getFirstAsync<HadithRow>(
    `
      ${HADITH_SELECT}

      WHERE h.id = ?

      LIMIT 1;
    `,
    [hadithId],
  );

  return row ? mapHadith(row) : null;
}

// --------------------------------------------------
// SEARCH EXACT HADITH NUMBER
// --------------------------------------------------

export async function getHadithsByNumber(
  editionId: string,
  hadithNumber: string | number,
): Promise<HadithRecord[]> {
  const numberLabel = String(hadithNumber).trim();

  if (!numberLabel) {
    return [];
  }

  const db = await getHadithDatabase();

  const rows = await db.getAllAsync<HadithRow>(
    `
      ${HADITH_SELECT}

      WHERE h.edition_id = ?
        AND h.hadith_number = ?

      ORDER BY h.display_order ASC;
    `,
    [editionId, numberLabel],
  );

  return rows.map(mapHadith);
}
