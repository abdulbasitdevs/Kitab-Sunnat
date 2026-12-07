import { inflateSync, strFromU8 } from "fflate";
import { getQuranDatabase } from "../quranConnection";

// --------------------------------------------------
// TAFSEER TYPES
// --------------------------------------------------

export type TafseerSource = {
  id: string;
  language: string;
  bookName: string;
  bookNameUrdu: string;
  authorName: string;
  authorNameUrdu: string;
  edition: string;
  sourceProvider: string;
  sourceUrl: string;
};

export type TafseerNote = {
  sourceId: string;
  noteId: string;
  ayahId: number;
  surahId: number;
  ayahNumber: number;
  text: string;
  referenceLabel: string;
  position: number;
  sourceUrl: string;
  isSupplementary: boolean;
};

export type TafseerAvailability = {
  sourceId: string;
  ayahId: number;
  available: boolean;
  noteCount: number;
};

// --------------------------------------------------
// INTERNAL DATABASE ROW TYPES
// --------------------------------------------------

type TafseerSourceRow = {
  id: string;
  language: string;
  book_name: string;
  book_name_urdu: string;
  author_name: string;
  author_name_urdu: string;
  edition: string;
  source_provider: string;
  source_url: string;
};

type TafseerNoteRow = {
  source_id: string;
  note_id: string;
  ayah_id: number;
  surah_id: number;
  ayah_number: number;
  text_tafseer: string;
  reference_label: string;
  position: number;
  source_url: string;
  is_supplementary: number;
};

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

const TOTAL_QURAN_AYAHS = 6236;

function validateAyahId(ayahId: number): void {
  if (
    !Number.isSafeInteger(ayahId) ||
    ayahId < 1 ||
    ayahId > TOTAL_QURAN_AYAHS
  ) {
    throw new Error(`Invalid Quran Ayah ID: ${ayahId}`);
  }
}

function validateSourceId(sourceId: string): void {
  if (typeof sourceId !== "string" || !/^[a-z0-9_]+$/.test(sourceId)) {
    throw new Error(`Invalid Tafseer source ID: ${sourceId}`);
  }
}

// --------------------------------------------------
// DATABASE SCHEMA AVAILABILITY
// --------------------------------------------------

async function hasTafseerSchema(): Promise<boolean> {
  const db = await getQuranDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>(`
    SELECT COUNT(*) AS total
    FROM sqlite_master
    WHERE type = 'table'
      AND name IN (
        'tafseer_sources',
        'tafseer_notes',
        'tafseer_ayah_links'
      );
  `);

  return result?.total === 3;
}

// --------------------------------------------------
// DATABASE ROW MAPPING
// --------------------------------------------------

function mapSource(row: TafseerSourceRow): TafseerSource {
  return {
    id: row.id,
    language: row.language,
    bookName: row.book_name,
    bookNameUrdu: row.book_name_urdu,
    authorName: row.author_name,
    authorNameUrdu: row.author_name_urdu,
    edition: row.edition,
    sourceProvider: row.source_provider,
    sourceUrl: row.source_url,
  };
}

function decodeTafseerText(value: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length % 2 !== 0 ||
    !/^[0-9a-f]+$/i.test(value)
  ) {
    throw new Error("Invalid compressed Tafseer data.");
  }

  const bytes = new Uint8Array(value.length / 2);

  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16);
  }

  return strFromU8(inflateSync(bytes));
}
function mapNote(row: TafseerNoteRow): TafseerNote {
  return {
    sourceId: row.source_id,
    noteId: row.note_id,
    ayahId: row.ayah_id,
    surahId: row.surah_id,
    ayahNumber: row.ayah_number,

    // Restore original Tafseer text losslessly.
    text: decodeTafseerText(row.text_tafseer),

    referenceLabel: row.reference_label,
    position: row.position,
    sourceUrl: row.source_url,
    isSupplementary: row.is_supplementary === 1,
  };
}

// --------------------------------------------------
// COMMON DATABASE SELECT FIELDS
// --------------------------------------------------

const SOURCE_FIELDS = `
  id,
  language,
  book_name,
  book_name_urdu,
  author_name,
  author_name_urdu,
  edition,
  source_provider,
  source_url
`;

const NOTE_FIELDS = `
  n.source_id,
  n.note_id,
  l.ayah_id,
  a.surah_id,
  a.ayah_number,
HEX(n.text_tafseer) AS text_tafseer,
  l.reference_label,
  l.position,
  n.source_url,
  n.is_supplementary
`;

const NOTE_JOINS = `
  FROM tafseer_ayah_links AS l

  INNER JOIN tafseer_notes AS n
    ON n.source_id = l.source_id
    AND n.note_id = l.note_id

  INNER JOIN ayahs AS a
    ON a.id = l.ayah_id

  INNER JOIN tafseer_sources AS s
    ON s.id = l.source_id
`;

// --------------------------------------------------
// GET ALL AVAILABLE TAFSEER SOURCES
// --------------------------------------------------

export async function getAllTafseerSources(): Promise<TafseerSource[]> {
  if (!(await hasTafseerSchema())) {
    return [];
  }

  const db = await getQuranDatabase();

  const rows = await db.getAllAsync<TafseerSourceRow>(
    `
      SELECT ${SOURCE_FIELDS}
      FROM tafseer_sources

      WHERE (
        ? = 1
        OR approved_for_public_release = 1
      )

      ORDER BY id ASC;
    `,
    __DEV__ ? 1 : 0,
  );

  return rows.map(mapSource);
}

// --------------------------------------------------
// GET SPECIFIC TAFSEER SOURCE
// --------------------------------------------------

export async function getTafseerSourceById(
  sourceId: string,
): Promise<TafseerSource | null> {
  validateSourceId(sourceId);

  if (!(await hasTafseerSchema())) {
    return null;
  }

  const db = await getQuranDatabase();

  const row = await db.getFirstAsync<TafseerSourceRow>(
    `
      SELECT ${SOURCE_FIELDS}
      FROM tafseer_sources

      WHERE id = ?
        AND (
          ? = 1
          OR approved_for_public_release = 1
        );
    `,
    sourceId,
    __DEV__ ? 1 : 0,
  );

  return row ? mapSource(row) : null;
}

// --------------------------------------------------
// GET TAFSEER NOTES FOR ONE AYAH
// --------------------------------------------------

export async function getTafseerByAyah(
  ayahId: number,
  sourceId: string,
): Promise<TafseerNote[]> {
  validateAyahId(ayahId);
  validateSourceId(sourceId);

  if (!(await hasTafseerSchema())) {
    return [];
  }

  const db = await getQuranDatabase();

  const rows = await db.getAllAsync<TafseerNoteRow>(
    `
      SELECT ${NOTE_FIELDS}

      ${NOTE_JOINS}

      WHERE l.ayah_id = ?
        AND l.source_id = ?
        AND (
          ? = 1
          OR s.approved_for_public_release = 1
        )

      ORDER BY l.position ASC;
    `,
    ayahId,
    sourceId,
    __DEV__ ? 1 : 0,
  );

  return rows.map(mapNote);
}

// --------------------------------------------------
// GET TAFSEER NOTES FOR MULTIPLE AYAHS
// --------------------------------------------------

export async function getTafseerByAyahs(
  ayahIds: readonly number[],
  sourceId: string,
): Promise<TafseerNote[]> {
  validateSourceId(sourceId);

  for (const ayahId of ayahIds) {
    validateAyahId(ayahId);
  }

  // Remove duplicate Ayah IDs and preserve
  // original Quran ordering.

  const uniqueAyahIds = [...new Set(ayahIds)].sort((a, b) => a - b);

  if (uniqueAyahIds.length === 0) {
    return [];
  }

  if (!(await hasTafseerSchema())) {
    return [];
  }

  const db = await getQuranDatabase();

  // Process large requests in batches to avoid
  // SQLite parameter limits.

  const BATCH_SIZE = 400;

  const notes: TafseerNote[] = [];

  for (let index = 0; index < uniqueAyahIds.length; index += BATCH_SIZE) {
    const batch = uniqueAyahIds.slice(index, index + BATCH_SIZE);

    const placeholders = batch.map(() => "?").join(", ");

    const rows = await db.getAllAsync<TafseerNoteRow>(
      `
          SELECT ${NOTE_FIELDS}

          ${NOTE_JOINS}

          WHERE l.source_id = ?
            AND l.ayah_id IN (${placeholders})
            AND (
              ? = 1
              OR s.approved_for_public_release = 1
            )

          ORDER BY
            l.ayah_id ASC,
            l.position ASC;
        `,
      sourceId,
      ...batch,
      __DEV__ ? 1 : 0,
    );

    notes.push(...rows.map(mapNote));
  }

  return notes;
}

// --------------------------------------------------
// CHECK DIRECT TAFSEER AVAILABILITY
// --------------------------------------------------

export async function getTafseerAvailability(
  ayahId: number,
  sourceId: string,
): Promise<TafseerAvailability> {
  validateAyahId(ayahId);
  validateSourceId(sourceId);

  if (!(await hasTafseerSchema())) {
    return {
      sourceId,
      ayahId,
      available: false,
      noteCount: 0,
    };
  }

  const db = await getQuranDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>(
    `
      SELECT COUNT(*) AS total

      FROM tafseer_ayah_links AS l

      INNER JOIN tafseer_sources AS s
        ON s.id = l.source_id

      WHERE l.ayah_id = ?
        AND l.source_id = ?
        AND (
          ? = 1
          OR s.approved_for_public_release = 1
        );
    `,
    ayahId,
    sourceId,
    __DEV__ ? 1 : 0,
  );

  const noteCount = result?.total ?? 0;

  return {
    sourceId,
    ayahId,
    available: noteCount > 0,
    noteCount,
  };
}
