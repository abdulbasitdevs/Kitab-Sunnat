import { Asset } from "expo-asset";

import {
  deserializeDatabaseAsync,
  importDatabaseFromAssetAsync,
  openDatabaseAsync,
  type SQLiteDatabase,
} from "expo-sqlite";

import { Platform } from "react-native";

// --------------------------------------------------
// DATABASE CONFIGURATION
// --------------------------------------------------

const USE_DEVELOPMENT_CONTENT = __DEV__;

const SUPPORTED_SCHEMA_VERSION = 6;
const SUPPORTED_REGISTRY_VERSION = 1;

const PRODUCTION_CONTENT_VERSION = "2";

const EXPECTED_SURAH_COUNT = 114;
const EXPECTED_AYAH_COUNT = 6236;
const EXPECTED_JUZ_COUNT = 30;

// --------------------------------------------------
// SOURCE REGISTRY TYPES
// --------------------------------------------------

type TranslationSourceConfig = {
  id: string;
  language: "ur" | "en";
  edition: string;
  version?: string;
  format: string;
  datasetPath: string;
  metadataPath: string;
  sha256: string;
  expectedAyahs: number;
  expectedFootnotes: number;
};

type TafseerSourceConfig = {
  id: string;
  language: "ur" | "en";
  edition: string;
  format: string;
  datasetPath: string;
  metadataPath: string;
  supplementaryDatasetPath?: string;
  sha256: string;
  supplementarySha256?: string;
  expectedAyahs: number;
  expectedNotes: number;
  expectedLinks: number;
  expectedAyahsWithNotes: number;
  expectedSupplementaryNotes: number;
};

type QuranSourceRegistry = {
  registryVersion: number;
  schemaVersion: number;
  contentRevision: number;

  arabic: {
    datasetPath: string;
    baseDatabasePath: string;
    sha256: string;
    expectedSurahs: number;
    expectedAyahs: number;
    expectedJuzs: number;
  };

  translations: TranslationSourceConfig[];

  tafseers: TafseerSourceConfig[];
};

type StoredTranslationSource = {
  id: string;
  language: string;
  edition: string;
  source_sha256: string;
  metadata_json: string;
  original_edition_verified: number;
  redistribution_verified: number;
  approved_for_public_release: number;
};

type StoredTafseerSource = StoredTranslationSource & {
  book_name: string;
  book_name_urdu: string;
  author_name: string;
  author_name_urdu: string;
  source_provider: string;
  source_url: string;
};

// --------------------------------------------------
// LOAD DEVELOPMENT SOURCE REGISTRY
// --------------------------------------------------

const SOURCE_REGISTRY: QuranSourceRegistry | null = USE_DEVELOPMENT_CONTENT
  ? require("../../scripts/quran-sources.json")
  : null;

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function isPositiveInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function isNonnegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function isHash(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

function isText(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    !value.includes("\uFFFD")
  );
}

// --------------------------------------------------
// VALIDATE CENTRAL SOURCE REGISTRY
// --------------------------------------------------

function validateSourceRegistry(registry: QuranSourceRegistry): void {
  assert(
    registry.registryVersion === SUPPORTED_REGISTRY_VERSION,
    "Unsupported Quran source registry version.",
  );

  assert(
    registry.schemaVersion === SUPPORTED_SCHEMA_VERSION,
    "Unsupported Quran database schema version.",
  );

  assert(
    isPositiveInteger(registry.contentRevision),
    "Invalid Quran content revision.",
  );

  assert(
    registry.arabic.expectedSurahs === EXPECTED_SURAH_COUNT &&
      registry.arabic.expectedAyahs === EXPECTED_AYAH_COUNT &&
      registry.arabic.expectedJuzs === EXPECTED_JUZ_COUNT &&
      isHash(registry.arabic.sha256),
    "Invalid Arabic Quran registry configuration.",
  );

  assert(
    Array.isArray(registry.translations),
    "Invalid translation source registry.",
  );

  assert(Array.isArray(registry.tafseers), "Invalid Tafseer source registry.");

  const sourceIds = new Set<string>();

  // Validate all registered translation sources.

  for (const source of registry.translations) {
    assert(
      typeof source.id === "string" && /^[a-z0-9_]+$/.test(source.id),
      "Invalid translation source ID.",
    );

    assert(
      !sourceIds.has(source.id),
      `Duplicate translation source: ${source.id}`,
    );

    sourceIds.add(source.id);

    assert(
      source.language === "ur" || source.language === "en",
      `Unsupported translation language: ${source.id}`,
    );

    assert(
      isText(source.edition) && isText(source.format),
      `Invalid translation configuration: ${source.id}`,
    );

    assert(isHash(source.sha256), `Invalid source fingerprint: ${source.id}`);

    assert(
      source.expectedAyahs === EXPECTED_AYAH_COUNT,
      `Invalid expected Ayah count: ${source.id}`,
    );

    assert(
      isNonnegativeInteger(source.expectedFootnotes) &&
        source.expectedFootnotes <= source.expectedAyahs,
      `Invalid expected footnotes: ${source.id}`,
    );
  }

  // Validate all registered Tafseer sources.

  for (const source of registry.tafseers) {
    assert(
      typeof source.id === "string" && /^[a-z0-9_]+$/.test(source.id),
      "Invalid Tafseer source ID.",
    );

    assert(!sourceIds.has(source.id), `Duplicate Tafseer source: ${source.id}`);

    sourceIds.add(source.id);

    assert(
      source.language === "ur" || source.language === "en",
      `Unsupported Tafseer language: ${source.id}`,
    );

    assert(
      isText(source.edition) && isText(source.format) && isHash(source.sha256),
      `Invalid Tafseer configuration: ${source.id}`,
    );

    assert(
      source.expectedAyahs === EXPECTED_AYAH_COUNT,
      `Invalid Tafseer Ayah count: ${source.id}`,
    );

    assert(
      isPositiveInteger(source.expectedNotes) &&
        isPositiveInteger(source.expectedLinks) &&
        isPositiveInteger(source.expectedAyahsWithNotes) &&
        isNonnegativeInteger(source.expectedSupplementaryNotes),
      `Invalid Tafseer statistics: ${source.id}`,
    );

    assert(
      source.expectedLinks >= source.expectedNotes &&
        source.expectedAyahsWithNotes <= source.expectedAyahs &&
        source.expectedAyahsWithNotes <= source.expectedLinks &&
        source.expectedSupplementaryNotes <= source.expectedNotes,
      `Inconsistent Tafseer statistics: ${source.id}`,
    );

    if (source.expectedSupplementaryNotes > 0) {
      assert(
        isText(source.supplementaryDatasetPath) &&
          isHash(source.supplementarySha256),
        `Invalid supplementary Tafseer configuration: ${source.id}`,
      );
    } else {
      assert(
        source.supplementaryDatasetPath == null &&
          source.supplementarySha256 == null,
        `Unexpected supplementary Tafseer configuration: ${source.id}`,
      );
    }
  }
}

// --------------------------------------------------
// REVISION-BASED DATABASE CONFIGURATION
// --------------------------------------------------

function getDatabaseConfiguration() {
  if (USE_DEVELOPMENT_CONTENT) {
    assert(SOURCE_REGISTRY, "Development Quran source registry is missing.");

    validateSourceRegistry(SOURCE_REGISTRY);

    const schemaVersion = SOURCE_REGISTRY.schemaVersion;

    const contentRevision = SOURCE_REGISTRY.contentRevision;

    return {
      name: `quran-content-s${schemaVersion}-r${contentRevision}.dev.db`,

      assetId: require("../../assets/database/quran-content.dev.db"),

      contentVersion: String(schemaVersion),

      schemaVersion,

      contentRevision,

      development: true,
    };
  }

  return {
    name: "quran-content-v2.db",

    assetId: require("../../assets/database/quran-content-v2.db"),

    contentVersion: PRODUCTION_CONTENT_VERSION,

    schemaVersion: 2,

    contentRevision: null,

    development: false,
  };
}

let databasePromise: Promise<SQLiteDatabase> | null = null;

// --------------------------------------------------
// READ DATABASE METADATA
// --------------------------------------------------

async function getMetadataValue(
  db: SQLiteDatabase,
  key: string,
): Promise<string | null> {
  const result = await db.getFirstAsync<{
    value: string;
  }>(
    `
      SELECT value
      FROM dataset_metadata
      WHERE key = ?;
    `,
    key,
  );

  return result?.value ?? null;
}

async function verifyMetadataValue(
  db: SQLiteDatabase,
  key: string,
  expectedValue: string,
): Promise<void> {
  const actualValue = await getMetadataValue(db, key);

  assert(
    actualValue === expectedValue,
    `Quran database metadata mismatch: ${key}. Expected ${expectedValue}, received ${actualValue}.`,
  );
}

// --------------------------------------------------
// DATABASE COUNT HELPER
// --------------------------------------------------

async function getCount(
  db: SQLiteDatabase,
  sql: string,
  ...params: (string | number)[]
): Promise<number> {
  const result = await db.getFirstAsync<{
    total: number;
  }>(sql, ...params);

  assert(
    result !== null && isNonnegativeInteger(result.total),
    "Unable to verify Quran database count.",
  );

  return result.total;
}

// --------------------------------------------------
// VALIDATE DEVELOPMENT DATABASE VERSION
// --------------------------------------------------

async function validateDevelopmentVersion(
  db: SQLiteDatabase,
  registry: QuranSourceRegistry,
): Promise<void> {
  await verifyMetadataValue(db, "build_type", "development_only");

  await verifyMetadataValue(db, "public_release_approved", "false");

  // Verify the supported Tafseer compression format.

  await verifyMetadataValue(db, "tafseer_storage_format", "blob");

  await verifyMetadataValue(db, "tafseer_compression", "deflate-raw");

  await verifyMetadataValue(db, "tafseer_compression_version", "1");

  await verifyMetadataValue(db, "tafseer_text_encoding", "utf-8");

  await verifyMetadataValue(
    db,
    "schema_version",
    String(registry.schemaVersion),
  );

  await verifyMetadataValue(
    db,
    "content_revision",
    String(registry.contentRevision),
  );

  await verifyMetadataValue(
    db,
    "registry_version",
    String(registry.registryVersion),
  );
}

// --------------------------------------------------
// VALIDATE ORIGINAL QURAN CONTENT
// --------------------------------------------------

async function validateArabicContent(
  db: SQLiteDatabase,
  expectedContentVersion: string,
): Promise<void> {
  const surahs = await getCount(db, "SELECT COUNT(*) AS total FROM surahs;");

  const ayahs = await getCount(db, "SELECT COUNT(*) AS total FROM ayahs;");

  const juzs = await getCount(db, "SELECT COUNT(*) AS total FROM juz;");

  const coverage = await getCount(
    db,
    "SELECT SUM(total_ayahs) AS total FROM juz;",
  );

  await verifyMetadataValue(db, "content_version", expectedContentVersion);

  assert(
    surahs === EXPECTED_SURAH_COUNT,
    "Quran Surah count validation failed.",
  );

  assert(ayahs === EXPECTED_AYAH_COUNT, "Quran Ayah count validation failed.");

  assert(juzs === EXPECTED_JUZ_COUNT, "Quran Parah count validation failed.");

  assert(
    coverage === EXPECTED_AYAH_COUNT,
    "Quran Parah coverage validation failed.",
  );

  if (__DEV__) {
    console.log("✅ Total Surahs:", surahs);

    console.log("✅ Total Ayahs:", ayahs);

    console.log("✅ Total Parahs:", juzs);

    console.log("✅ Parah Ayah coverage:", coverage);
  }
}

// --------------------------------------------------
// VALIDATE INDIVIDUAL TRANSLATION SOURCE
// --------------------------------------------------

async function validateTranslationSource(
  db: SQLiteDatabase,
  expected: TranslationSourceConfig,
  source: StoredTranslationSource,
): Promise<{
  translations: number;
  footnotes: number;
}> {
  assert(
    source.id === expected.id &&
      source.language === expected.language &&
      source.edition === expected.edition,
    `Translation source mismatch: ${expected.id}`,
  );

  assert(
    isHash(source.source_sha256) &&
      source.source_sha256.toLowerCase() === expected.sha256.toLowerCase(),
    `Translation fingerprint mismatch: ${expected.id}`,
  );

  assert(
    source.original_edition_verified === 0 &&
      source.redistribution_verified === 0 &&
      source.approved_for_public_release === 0,
    `Unexpected source approval flags: ${expected.id}`,
  );

  const sourceMetadata = JSON.parse(source.metadata_json);

  assert(
    sourceMetadata.id === expected.id &&
      sourceMetadata.language === expected.language &&
      sourceMetadata.edition === expected.edition,
    `Invalid stored source metadata: ${expected.id}`,
  );

  if (expected.version) {
    assert(
      sourceMetadata.version === expected.version,
      `Source version mismatch: ${expected.id}`,
    );
  }

  assert(
    isHash(sourceMetadata.dataset?.sha256) &&
      sourceMetadata.dataset.sha256.toLowerCase() ===
        expected.sha256.toLowerCase(),
    `Source metadata fingerprint mismatch: ${expected.id}`,
  );

  assert(
    sourceMetadata.licensing?.approvedForPublicRelease === false,
    `Unexpected public release approval: ${expected.id}`,
  );

  // Verify complete translation count.

  const translations = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM ayah_translations
      WHERE source_id = ?;
    `,
    expected.id,
  );

  assert(
    translations === expected.expectedAyahs,
    `Translation completeness validation failed: ${expected.id}`,
  );

  // Verify every Arabic Ayah has a translation.

  const missingTranslations = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM ayahs AS a

      LEFT JOIN ayah_translations AS t
        ON t.ayah_id = a.id
        AND t.source_id = ?

      WHERE t.ayah_id IS NULL
        OR t.text_translation IS NULL
        OR TRIM(t.text_translation) = ''
        OR INSTR(t.text_translation, CHAR(65533)) > 0;
    `,
    expected.id,
  );

  assert(
    missingTranslations === 0,
    `Missing or invalid translations: ${expected.id}`,
  );

  // Verify nonempty translation footnotes.

  const footnotes = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM ayah_translation_footnotes
      WHERE source_id = ?
        AND TRIM(text_footnotes) <> '';
    `,
    expected.id,
  );

  assert(
    footnotes === expected.expectedFootnotes,
    `Footnotes validation failed: ${expected.id}`,
  );

  const invalidFootnotes = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM ayah_translation_footnotes
      WHERE source_id = ?
        AND INSTR(text_footnotes, CHAR(65533)) > 0;
    `,
    expected.id,
  );

  assert(invalidFootnotes === 0, `Invalid footnotes detected: ${expected.id}`);

  console.log(`✅ Translation source verified: ${expected.id}`);

  console.log(`✅ ${expected.id} translations:`, translations);

  console.log(`✅ ${expected.id} missing translations:`, missingTranslations);

  console.log(`✅ ${expected.id} nonempty footnotes:`, footnotes);

  return {
    translations,
    footnotes,
  };
}

// --------------------------------------------------
// VALIDATE INDIVIDUAL TAFSEER SOURCE
// --------------------------------------------------

async function validateTafseerSource(
  db: SQLiteDatabase,
  expected: TafseerSourceConfig,
  source: StoredTafseerSource,
): Promise<{
  notes: number;
  links: number;
  coveredAyahs: number;
  supplementaryNotes: number;
}> {
  assert(
    source.id === expected.id &&
      source.language === expected.language &&
      source.edition === expected.edition,
    `Tafseer source mismatch: ${expected.id}`,
  );

  assert(
    isText(source.book_name) &&
      isText(source.book_name_urdu) &&
      isText(source.author_name) &&
      isText(source.author_name_urdu) &&
      isText(source.source_provider) &&
      isText(source.source_url),
    `Incomplete Tafseer source: ${expected.id}`,
  );

  assert(
    isHash(source.source_sha256) &&
      source.source_sha256.toLowerCase() === expected.sha256.toLowerCase(),
    `Tafseer fingerprint mismatch: ${expected.id}`,
  );

  // Development-only Tafseer release protection.

  assert(
    source.original_edition_verified === 0 &&
      source.redistribution_verified === 0 &&
      source.approved_for_public_release === 0,
    `Unexpected Tafseer approval flags: ${expected.id}`,
  );

  const sourceMetadata = JSON.parse(source.metadata_json);

  assert(
    sourceMetadata.id === expected.id &&
      sourceMetadata.language === expected.language &&
      sourceMetadata.edition === expected.edition &&
      sourceMetadata.contentType === "tafseer" &&
      sourceMetadata.dataset?.format === expected.format,
    `Invalid stored Tafseer metadata: ${expected.id}`,
  );

  assert(
    sourceMetadata.book?.name === source.book_name &&
      sourceMetadata.book?.nameUrdu === source.book_name_urdu &&
      sourceMetadata.author?.name === source.author_name &&
      sourceMetadata.author?.nameUrdu === source.author_name_urdu &&
      sourceMetadata.source?.provider === source.source_provider &&
      sourceMetadata.source?.resourceUrl === source.source_url,
    `Tafseer attribution mismatch: ${expected.id}`,
  );

  assert(
    isHash(sourceMetadata.dataset?.sha256) &&
      sourceMetadata.dataset.sha256.toLowerCase() ===
        expected.sha256.toLowerCase(),
    `Tafseer metadata fingerprint mismatch: ${expected.id}`,
  );

  assert(
    sourceMetadata.licensing?.approvedForPublicRelease === false,
    `Unexpected Tafseer release approval: ${expected.id}`,
  );

  // Verify supplementary dataset metadata.

  if (expected.expectedSupplementaryNotes > 0) {
    assert(
      isHash(sourceMetadata.supplementaryDataset?.sha256) &&
        sourceMetadata.supplementaryDataset.sha256.toLowerCase() ===
          expected.supplementarySha256?.toLowerCase(),
      `Supplementary fingerprint mismatch: ${expected.id}`,
    );

    assert(
      sourceMetadata.supplementaryDataset.totalNotes ===
        expected.expectedSupplementaryNotes,
      `Supplementary metadata count mismatch: ${expected.id}`,
    );

    const supplementaryMetadata = sourceMetadata.supplementaryDataset.notes;

    assert(
      Array.isArray(supplementaryMetadata) &&
        supplementaryMetadata.length === expected.expectedSupplementaryNotes,
      `Invalid supplementary attribution: ${expected.id}`,
    );

    // Verify each supplementary note attribution
    // and its original Ayah mapping.

    for (const note of supplementaryMetadata) {
      assert(
        isText(note.noteId) &&
          isText(note.ayah) &&
          isText(note.sourceUrl) &&
          /^\d+:\d+$/.test(note.ayah),
        `Invalid supplementary note metadata: ${expected.id}`,
      );

      const [surahNumber, ayahNumber] = note.ayah.split(":").map(Number);

      const matchingNotes = await getCount(
        db,
        `
          SELECT COUNT(*) AS total
          FROM tafseer_notes AS n

          INNER JOIN tafseer_ayah_links AS l
            ON l.source_id = n.source_id
            AND l.note_id = n.note_id

          INNER JOIN ayahs AS a
            ON a.id = l.ayah_id

          WHERE n.source_id = ?
            AND n.note_id = ?
            AND n.source_url = ?
            AND n.is_supplementary = 1
            AND a.surah_id = ?
            AND a.ayah_number = ?;
        `,
        expected.id,
        note.noteId,
        note.sourceUrl,
        surahNumber,
        ayahNumber,
      );

      assert(
        matchingNotes === 1,
        `Supplementary note mapping mismatch: ${note.noteId}`,
      );
    }
  } else {
    assert(
      sourceMetadata.supplementaryDataset == null,
      `Unexpected supplementary metadata: ${expected.id}`,
    );
  }

  // Verify total original Tafseer notes.

  const notes = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM tafseer_notes
      WHERE source_id = ?;
    `,
    expected.id,
  );

  assert(
    notes === expected.expectedNotes,
    `Tafseer note count mismatch: ${expected.id}`,
  );

  // Verify all original Ayah links.

  const links = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM tafseer_ayah_links
      WHERE source_id = ?;
    `,
    expected.id,
  );

  assert(
    links === expected.expectedLinks,
    `Tafseer link count mismatch: ${expected.id}`,
  );

  // Direct Tafseer coverage may be smaller
  // than the complete number of Quran Ayahs.

  const coveredAyahs = await getCount(
    db,
    `
      SELECT COUNT(DISTINCT ayah_id) AS total
      FROM tafseer_ayah_links
      WHERE source_id = ?;
    `,
    expected.id,
  );

  assert(
    coveredAyahs === expected.expectedAyahsWithNotes,
    `Tafseer Ayah coverage mismatch: ${expected.id}`,
  );

  const supplementaryNotes = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM tafseer_notes
      WHERE source_id = ?
        AND is_supplementary = 1;
    `,
    expected.id,
  );

  assert(
    supplementaryNotes === expected.expectedSupplementaryNotes,
    `Supplementary note count mismatch: ${expected.id}`,
  );

  // Reject empty or invalid Tafseer text.

  // Reject empty or invalid compressed Tafseer storage.
  // Original text integrity is verified during database build.

  const invalidNotes = await getCount(
    db,
    `
    SELECT COUNT(*) AS total
    FROM tafseer_notes
    WHERE source_id = ?
      AND (
        text_tafseer IS NULL
        OR typeof(text_tafseer) <> 'blob'
        OR length(text_tafseer) = 0
        OR TRIM(source_url) = ''
        OR is_supplementary NOT IN (0, 1)
      );
  `,
    expected.id,
  );

  assert(invalidNotes === 0, `Invalid Tafseer notes detected: ${expected.id}`);

  // Every stored note must have an Ayah link.

  const orphanNotes = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM tafseer_notes AS n

      WHERE n.source_id = ?
        AND NOT EXISTS (
          SELECT 1
          FROM tafseer_ayah_links AS l

          WHERE l.source_id = n.source_id
            AND l.note_id = n.note_id
        );
    `,
    expected.id,
  );

  assert(orphanNotes === 0, `Orphan Tafseer notes detected: ${expected.id}`);

  // Validate every note and Ayah reference.

  const invalidLinks = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM tafseer_ayah_links AS l

      LEFT JOIN tafseer_notes AS n
        ON n.source_id = l.source_id
        AND n.note_id = l.note_id

      LEFT JOIN ayahs AS a
        ON a.id = l.ayah_id

      WHERE l.source_id = ?
        AND (
          n.note_id IS NULL
          OR a.id IS NULL
          OR l.position <= 0
          OR TRIM(l.reference_label) = ''
        );
    `,
    expected.id,
  );

  assert(invalidLinks === 0, `Invalid Tafseer links detected: ${expected.id}`);

  // Ensure note positions are consecutive
  // within each Ayah.

  const invalidOrdering = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM (
        SELECT ayah_id
        FROM tafseer_ayah_links
        WHERE source_id = ?

        GROUP BY ayah_id

        HAVING MIN(position) <> 1
          OR MAX(position) <> COUNT(*)
          OR COUNT(DISTINCT position) <> COUNT(*)
      );
    `,
    expected.id,
  );

  assert(
    invalidOrdering === 0,
    `Invalid Tafseer note ordering: ${expected.id}`,
  );

  console.log(`✅ Tafseer source verified: ${expected.id}`);

  console.log(`✅ ${expected.id} notes:`, notes);

  console.log(`✅ ${expected.id} Ayah links:`, links);

  console.log(`✅ ${expected.id} Ayahs with direct notes:`, coveredAyahs);

  console.log(`✅ ${expected.id} supplementary notes:`, supplementaryNotes);

  console.log(`✅ ${expected.id} invalid or orphan notes: 0`);

  return {
    notes,
    links,
    coveredAyahs,
    supplementaryNotes,
  };
}

// --------------------------------------------------
// AUTOMATIC TRANSLATION CONTENT VALIDATION
// --------------------------------------------------

async function validateAllTranslations(
  db: SQLiteDatabase,
  registry: QuranSourceRegistry,
): Promise<void> {
  const storedSources = await db.getAllAsync<StoredTranslationSource>(
    `
        SELECT
          id,
          language,
          edition,
          source_sha256,
          metadata_json,
          original_edition_verified,
          redistribution_verified,
          approved_for_public_release

        FROM translation_sources

        ORDER BY id;
      `,
  );

  assert(
    storedSources.length === registry.translations.length,
    "Translation source count mismatch.",
  );

  const sourceMap = new Map(storedSources.map((source) => [source.id, source]));

  let verifiedTranslations = 0;
  let verifiedFootnotes = 0;

  for (const expected of registry.translations) {
    const source = sourceMap.get(expected.id);

    assert(source, `Registered source missing from database: ${expected.id}`);

    const result = await validateTranslationSource(db, expected, source);

    verifiedTranslations += result.translations;
    verifiedFootnotes += result.footnotes;
  }

  const expectedTotalTranslations = registry.translations.reduce(
    (total, source) => total + source.expectedAyahs,
    0,
  );

  const expectedTotalFootnotes = registry.translations.reduce(
    (total, source) => total + source.expectedFootnotes,
    0,
  );

  const totalTranslations = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM ayah_translations;
    `,
  );

  assert(
    totalTranslations === expectedTotalTranslations &&
      verifiedTranslations === expectedTotalTranslations,
    "Combined translation count validation failed.",
  );

  const totalFootnotes = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM ayah_translation_footnotes
      WHERE TRIM(text_footnotes) <> '';
    `,
  );

  assert(
    totalFootnotes === expectedTotalFootnotes &&
      verifiedFootnotes === expectedTotalFootnotes,
    "Combined footnotes validation failed.",
  );

  const totalFootnoteRecords = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM ayah_translation_footnotes;
    `,
  );

  // Verify stored database metadata totals.

  await verifyMetadataValue(
    db,
    "translation_source_count",
    String(registry.translations.length),
  );

  await verifyMetadataValue(
    db,
    "translation_ayah_count",
    String(expectedTotalTranslations),
  );

  await verifyMetadataValue(
    db,
    "translation_footnote_record_count",
    String(totalFootnoteRecords),
  );

  await verifyMetadataValue(
    db,
    "translation_nonempty_footnote_count",
    String(expectedTotalFootnotes),
  );

  console.log(
    "✅ Automatically verified translation sources:",
    storedSources.length,
  );

  console.log("✅ Total translations:", totalTranslations);

  console.log("✅ Total nonempty footnotes:", totalFootnotes);
}

// --------------------------------------------------
// AUTOMATIC TAFSEER CONTENT VALIDATION
// --------------------------------------------------

async function validateAllTafseers(
  db: SQLiteDatabase,
  registry: QuranSourceRegistry,
): Promise<void> {
  const storedSources = await db.getAllAsync<StoredTafseerSource>(
    `
        SELECT
          id,
          language,
          edition,
          book_name,
          book_name_urdu,
          author_name,
          author_name_urdu,
          source_provider,
          source_url,
          source_sha256,
          metadata_json,
          original_edition_verified,
          redistribution_verified,
          approved_for_public_release

        FROM tafseer_sources

        ORDER BY id;
      `,
  );

  assert(
    storedSources.length === registry.tafseers.length,
    "Tafseer source count mismatch.",
  );

  const sourceMap = new Map(storedSources.map((source) => [source.id, source]));

  let verifiedNotes = 0;
  let verifiedLinks = 0;
  let verifiedCoveredAyahs = 0;
  let verifiedSupplementaryNotes = 0;

  // Automatically validate every
  // registered Tafseer source.

  for (const expected of registry.tafseers) {
    const source = sourceMap.get(expected.id);

    assert(source, `Registered Tafseer missing from database: ${expected.id}`);

    const result = await validateTafseerSource(db, expected, source);

    verifiedNotes += result.notes;

    verifiedLinks += result.links;

    verifiedCoveredAyahs += result.coveredAyahs;

    verifiedSupplementaryNotes += result.supplementaryNotes;
  }

  // Automatically calculate expected totals
  // from the central source registry.

  const expectedTotalNotes = registry.tafseers.reduce(
    (total, source) => total + source.expectedNotes,
    0,
  );

  const expectedTotalLinks = registry.tafseers.reduce(
    (total, source) => total + source.expectedLinks,
    0,
  );

  const expectedCoveredAyahs = registry.tafseers.reduce(
    (total, source) => total + source.expectedAyahsWithNotes,
    0,
  );

  const expectedSupplementaryNotes = registry.tafseers.reduce(
    (total, source) => total + source.expectedSupplementaryNotes,
    0,
  );

  const totalNotes = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM tafseer_notes;
    `,
  );

  const totalLinks = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM tafseer_ayah_links;
    `,
  );

  // Count distinct source/Ayah combinations,
  // not simply distinct Quran Ayahs.

  const totalCoveredAyahs = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM (
        SELECT source_id, ayah_id
        FROM tafseer_ayah_links

        GROUP BY source_id, ayah_id
      );
    `,
  );

  const totalSupplementaryNotes = await getCount(
    db,
    `
      SELECT COUNT(*) AS total
      FROM tafseer_notes
      WHERE is_supplementary = 1;
    `,
  );

  assert(
    totalNotes === expectedTotalNotes && verifiedNotes === expectedTotalNotes,
    "Combined Tafseer notes validation failed.",
  );

  assert(
    totalLinks === expectedTotalLinks && verifiedLinks === expectedTotalLinks,
    "Combined Tafseer links validation failed.",
  );

  assert(
    totalCoveredAyahs === expectedCoveredAyahs &&
      verifiedCoveredAyahs === expectedCoveredAyahs,
    "Combined Tafseer coverage validation failed.",
  );

  assert(
    totalSupplementaryNotes === expectedSupplementaryNotes &&
      verifiedSupplementaryNotes === expectedSupplementaryNotes,
    "Combined supplementary notes validation failed.",
  );

  // Verify stored Tafseer metadata totals.

  await verifyMetadataValue(
    db,
    "tafseer_source_count",
    String(registry.tafseers.length),
  );

  await verifyMetadataValue(
    db,
    "tafseer_note_count",
    String(expectedTotalNotes),
  );

  await verifyMetadataValue(
    db,
    "tafseer_ayah_link_count",
    String(expectedTotalLinks),
  );

  await verifyMetadataValue(
    db,
    "tafseer_ayah_count",
    String(expectedCoveredAyahs),
  );

  await verifyMetadataValue(
    db,
    "tafseer_supplementary_note_count",
    String(expectedSupplementaryNotes),
  );

  console.log(
    "✅ Automatically verified Tafseer sources:",
    storedSources.length,
  );

  console.log("✅ Total Tafseer notes:", totalNotes);

  console.log("✅ Total Tafseer Ayah links:", totalLinks);

  console.log("✅ Total Tafseer source/Ayah coverage:", totalCoveredAyahs);

  console.log("✅ Total supplementary Tafseer notes:", totalSupplementaryNotes);
}

// --------------------------------------------------
// AUTOMATIC DEVELOPMENT CONTENT VALIDATION
// --------------------------------------------------

async function validateDevelopmentContent(
  db: SQLiteDatabase,
  registry: QuranSourceRegistry,
): Promise<void> {
  await validateDevelopmentVersion(db, registry);

  await validateAllTranslations(db, registry);

  await validateAllTafseers(db, registry);

  // Verify database foreign key integrity.

  const violations = await db.getAllAsync("PRAGMA foreign_key_check;");

  assert(
    violations.length === 0,
    "Quran database foreign key violations detected.",
  );

  console.log("✅ Quran database foreign keys verified");

  console.log("⚠ Development content only — public release approval pending");
}

// --------------------------------------------------
// PREPARE QURAN DATABASE
// --------------------------------------------------

async function openQuranContentDatabase(
  configuration: ReturnType<typeof getDatabaseConfiguration>,
): Promise<SQLiteDatabase> {
  if (Platform.OS === "web") {
    // Bundled Quran content is immutable.
    // Avoid allocating an OPFS database file
    // for every content revision on the web.

    const asset = Asset.fromModule(configuration.assetId);

    await asset.downloadAsync();

    const response = await fetch(asset.localUri ?? asset.uri);

    if (!response.ok) {
      throw new Error(`Unable to load Quran asset: HTTP ${response.status}`);
    }

    const bytes = new Uint8Array(await response.arrayBuffer());

    const signature = [
      83, 81, 76, 105, 116, 101, 32, 102, 111, 114, 109, 97, 116, 32, 51, 0,
    ];

    assert(
      bytes.length >= 100 &&
        signature.every((value, index) => bytes[index] === value),
      "Invalid bundled Quran SQLite asset.",
    );

    return deserializeDatabaseAsync(bytes);
  }

  // Native platforms retain their existing
  // revision-based disk content lifecycle.

  await importDatabaseFromAssetAsync(configuration.name, {
    assetId: configuration.assetId,
    forceOverwrite: false,
  });

  return openDatabaseAsync(configuration.name);
}

// --------------------------------------------------
// VALIDATE AND CONNECT QURAN DATABASE
// --------------------------------------------------

async function prepareQuranDatabase(): Promise<SQLiteDatabase> {
  const configuration = getDatabaseConfiguration();

  const db = await openQuranContentDatabase(configuration);

  try {
    // Quran content must remain read-only.

    await db.execAsync("PRAGMA query_only = ON;");

    await validateArabicContent(db, configuration.contentVersion);

    if (configuration.development) {
      assert(SOURCE_REGISTRY, "Quran source registry is missing.");

      await validateDevelopmentContent(db, SOURCE_REGISTRY);
    }

    // Verify read-only protection.

    const protection = await db.getFirstAsync<{
      query_only: number;
    }>("PRAGMA query_only;");

    assert(
      protection?.query_only === 1,
      "Quran database read-only protection failed.",
    );

    if (__DEV__) {
      console.log("✅ Permanent Quran database connected");

      console.log("✅ Database name:", configuration.name);

      console.log(
        "✅ Quran storage mode:",
        Platform.OS === "web" ? "memory" : "disk",
      );

      console.log("✅ Schema version:", configuration.schemaVersion);

      console.log("✅ Content revision:", configuration.contentRevision);

      console.log("✅ Quran database read-only protection enabled");
    }

    return db;
  } catch (error) {
    await db.closeAsync().catch(() => undefined);

    throw error;
  }
}

// --------------------------------------------------
// REUSE DATABASE CONNECTION
// --------------------------------------------------

export function getQuranDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = prepareQuranDatabase().catch((error) => {
      databasePromise = null;

      throw error;
    });
  }

  return databasePromise;
}
