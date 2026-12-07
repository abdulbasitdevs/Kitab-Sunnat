import { createHash } from "node:crypto";

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
} from "node:fs";

import { dirname, isAbsolute, relative, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { loadTafseerSource } from "./adapters/tafseer-adapters.mjs";

import {
  createTafseerTables,
  importTafseerSources,
  verifyImportedTafseers,
} from "./adapters/tafseer-database.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const REGISTRY_PATH = resolve(ROOT, "scripts/quran-sources.json");

const OUTPUT_DIR = resolve(ROOT, "assets/database");

const OUTPUT_PATH = resolve(OUTPUT_DIR, "quran-content.dev.db");

const SUPPORTED_REGISTRY_VERSION = 1;
const SUPPORTED_SCHEMA_VERSION = 6;
const EXPECTED_BASE_VERSION = "2";

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function getHash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function decodeText(buffer) {
  return new TextDecoder("utf-8", {
    fatal: true,
  }).decode(buffer);
}

function readJson(path) {
  return JSON.parse(decodeText(readFileSync(path)));
}

function isText(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    !value.includes("\uFFFD")
  );
}

function isHash(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function resolveProjectPath(value) {
  assert(isText(value) && !isAbsolute(value), "Invalid project-relative path.");

  const resolved = resolve(ROOT, value);
  const difference = relative(ROOT, resolved);

  assert(
    difference !== ".." &&
      !difference.startsWith("../") &&
      !difference.startsWith("..\\") &&
      !isAbsolute(difference),
    "Path outside project directory.",
  );

  return resolved;
}

function verifyIntegrity(db) {
  const integrity = db.prepare("PRAGMA integrity_check").all();

  assert(
    integrity.length === 1 && integrity[0].integrity_check === "ok",
    "Database integrity check failed.",
  );

  const violations = db.prepare("PRAGMA foreign_key_check").all();

  assert(violations.length === 0, "Database foreign key violations detected.");
}

function getMetadata(db, key) {
  return (
    db
      .prepare(
        `
        SELECT value
        FROM dataset_metadata
        WHERE key = ?
      `,
      )
      .get(key)?.value ?? null
  );
}

// --------------------------------------------------
// LOAD CENTRAL SOURCE REGISTRY
// --------------------------------------------------

function loadRegistry() {
  const buffer = readFileSync(REGISTRY_PATH);
  const registry = JSON.parse(decodeText(buffer));

  assert(
    registry.registryVersion === SUPPORTED_REGISTRY_VERSION,
    "Unsupported source registry version.",
  );

  assert(
    registry.schemaVersion === SUPPORTED_SCHEMA_VERSION,
    "Unsupported Quran database schema version.",
  );

  assert(
    isPositiveInteger(registry.contentRevision),
    "Invalid Quran content revision.",
  );

  const arabic = registry.arabic;

  assert(
    arabic &&
      arabic.expectedSurahs === 114 &&
      arabic.expectedAyahs === 6236 &&
      arabic.expectedJuzs === 30 &&
      isHash(arabic.sha256),
    "Invalid Arabic Quran configuration.",
  );

  assert(
    Array.isArray(registry.translations),
    "Invalid translation source registry.",
  );

  assert(Array.isArray(registry.tafseers), "Invalid Tafseer source registry.");

  const sourceIds = new Set();

  // Validate translation source configuration.

  const translations = registry.translations.map((source) => {
    assert(
      typeof source.id === "string" && /^[a-z0-9_]+$/.test(source.id),
      "Invalid translation source ID.",
    );

    assert(!sourceIds.has(source.id), `Duplicate source ID: ${source.id}`);

    sourceIds.add(source.id);

    assert(
      ["ur", "en"].includes(source.language),
      `Unsupported language: ${source.id}`,
    );

    assert(
      isText(source.edition) && isText(source.format) && isHash(source.sha256),
      `Invalid source configuration: ${source.id}`,
    );

    assert(
      source.expectedAyahs === arabic.expectedAyahs,
      `Unexpected Ayah count: ${source.id}`,
    );

    assert(
      Number.isSafeInteger(source.expectedFootnotes) &&
        source.expectedFootnotes >= 0 &&
        source.expectedFootnotes <= source.expectedAyahs,
      `Invalid footnotes count: ${source.id}`,
    );

    return {
      ...source,
      sha256: source.sha256.toLowerCase(),
      datasetPath: resolveProjectPath(source.datasetPath),
      metadataPath: resolveProjectPath(source.metadataPath),
    };
  });

  // Validate Tafseer source configuration.

  const tafseers = registry.tafseers.map((source) => {
    assert(
      source && typeof source.id === "string" && /^[a-z0-9_]+$/.test(source.id),
      "Invalid Tafseer source ID.",
    );

    assert(!sourceIds.has(source.id), `Duplicate source ID: ${source.id}`);

    sourceIds.add(source.id);

    assert(
      ["ur", "en"].includes(source.language),
      `Unsupported language: ${source.id}`,
    );

    assert(
      isText(source.edition) && isText(source.format) && isHash(source.sha256),
      `Invalid Tafseer configuration: ${source.id}`,
    );

    assert(
      source.expectedAyahs === arabic.expectedAyahs,
      `Invalid Tafseer Ayah count: ${source.id}`,
    );

    for (const key of [
      "expectedNotes",
      "expectedLinks",
      "expectedAyahsWithNotes",
      "expectedSupplementaryNotes",
    ]) {
      assert(
        Number.isSafeInteger(source[key]) && source[key] >= 0,
        `Invalid ${key}: ${source.id}`,
      );
    }

    assert(
      source.expectedNotes > 0 &&
        source.expectedLinks >= source.expectedNotes &&
        source.expectedAyahsWithNotes > 0 &&
        source.expectedAyahsWithNotes <= source.expectedAyahs &&
        source.expectedAyahsWithNotes <= source.expectedLinks &&
        source.expectedSupplementaryNotes <= source.expectedNotes,
      `Inconsistent Tafseer counts: ${source.id}`,
    );

    const hasSupplement = source.expectedSupplementaryNotes > 0;

    assert(
      hasSupplement
        ? isText(source.supplementaryDatasetPath) &&
            isHash(source.supplementarySha256)
        : source.supplementaryDatasetPath == null &&
            source.supplementarySha256 == null,
      `Invalid supplementary configuration: ${source.id}`,
    );

    return {
      ...source,

      sha256: source.sha256.toLowerCase(),

      datasetPath: resolveProjectPath(source.datasetPath),

      metadataPath: resolveProjectPath(source.metadataPath),

      ...(hasSupplement
        ? {
            supplementaryDatasetPath: resolveProjectPath(
              source.supplementaryDatasetPath,
            ),

            supplementarySha256: source.supplementarySha256.toLowerCase(),
          }
        : {}),
    };
  });

  console.log("✅ Central source registry validated");

  console.log("Schema version:", registry.schemaVersion);

  console.log("Content revision:", registry.contentRevision);

  console.log("Registered translations:", translations.length);

  console.log("Registered Tafseers:", tafseers.length);

  return {
    ...registry,

    registryHash: getHash(buffer),

    arabic: {
      ...arabic,

      sha256: arabic.sha256.toLowerCase(),

      datasetPath: resolveProjectPath(arabic.datasetPath),

      baseDatabasePath: resolveProjectPath(arabic.baseDatabasePath),
    },

    translations,

    tafseers,
  };
}

// --------------------------------------------------
// READ ORIGINAL ARABIC QURAN
// --------------------------------------------------

function readOriginalQuran(config) {
  const buffer = readFileSync(config.datasetPath);

  assert(
    getHash(buffer) === config.sha256,
    "Original Quran fingerprint mismatch.",
  );

  const records = [];

  for (const line of decodeText(buffer).split(/\r?\n/)) {
    if (!line.trim() || line.startsWith("#")) {
      continue;
    }

    const match = line.match(/^(\d+)\|(\d+)\|(.+)$/u);

    assert(match, "Invalid original Quran record.");

    records.push({
      id: records.length + 1,
      surah_id: Number(match[1]),
      ayah_number: Number(match[2]),
      text_arabic: match[3],
    });
  }

  assert(
    records.length === config.expectedAyahs,
    "Original Quran Ayah count mismatch.",
  );

  assert(
    new Set(records.map((record) => record.surah_id)).size ===
      config.expectedSurahs,
    "Original Quran Surah count mismatch.",
  );

  console.log("✅ Original Quran fingerprint verified");

  return records;
}

// --------------------------------------------------
// VERIFY TRANSLATION SOURCE METADATA
// --------------------------------------------------

function verifySourceMetadata(source, metadata, actualHash) {
  assert(
    metadata.id === source.id,
    `Source metadata ID mismatch: ${source.id}`,
  );

  assert(
    metadata.language === source.language,
    `Source language mismatch: ${source.id}`,
  );

  assert(
    metadata.edition === source.edition,
    `Source edition mismatch: ${source.id}`,
  );

  if (source.version) {
    assert(
      metadata.version === source.version,
      `Source version mismatch: ${source.id}`,
    );
  }

  assert(
    isHash(metadata.dataset?.sha256) &&
      metadata.dataset.sha256.toLowerCase() === actualHash,
    `Metadata fingerprint mismatch: ${source.id}`,
  );

  assert(
    metadata.licensing?.approvedForPublicRelease === false,
    `Review public release approval separately: ${source.id}`,
  );

  assert(
    isText(metadata.translator?.name) &&
      isText(metadata.translator?.nameUrdu) &&
      isText(metadata.source?.provider) &&
      isText(metadata.source?.downloadUrl),
    `Incomplete source metadata: ${source.id}`,
  );
}

// --------------------------------------------------
// AL QURAN CLOUD JSON ADAPTER
// --------------------------------------------------

function readAlQuranCloudTranslation(buffer, source, originalAyahs) {
  const response = JSON.parse(decodeText(buffer));

  assert(
    response.status === "OK",
    `Invalid translation API status: ${source.id}`,
  );

  assert(
    response.data.edition.identifier === source.edition &&
      response.data.edition.language === source.language &&
      response.data.edition.type === "translation",
    `Unexpected translation edition: ${source.id}`,
  );

  const surahs = response.data.surahs;

  const expectedSurahs = new Set(originalAyahs.map((ayah) => ayah.surah_id))
    .size;

  assert(
    Array.isArray(surahs) && surahs.length === expectedSurahs,
    `Translation Surah count mismatch: ${source.id}`,
  );

  const records = [];

  for (let i = 0; i < surahs.length; i++) {
    const surah = surahs[i];

    assert(surah.number === i + 1, `Surah sequence mismatch: ${source.id}`);

    assert(
      Array.isArray(surah.ayahs),
      `Missing translation Ayahs: ${source.id}`,
    );

    const expectedCount = originalAyahs.filter(
      (ayah) => ayah.surah_id === surah.number,
    ).length;

    assert(
      surah.ayahs.length === expectedCount,
      `Ayah count mismatch in Surah ${surah.number}`,
    );

    for (const ayah of surah.ayahs) {
      const expected = originalAyahs[records.length];

      assert(
        expected &&
          ayah.number === expected.id &&
          surah.number === expected.surah_id &&
          ayah.numberInSurah === expected.ayah_number,
        `Translation numbering mismatch at ${ayah.number}`,
      );

      assert(isText(ayah.text), `Invalid translation text at ${ayah.number}`);

      records.push({
        ayahId: expected.id,
        text: ayah.text,
        footnotes: null,
      });
    }
  }

  return records;
}

// --------------------------------------------------
// QURANENC SQLITE ADAPTER
// --------------------------------------------------

function readQuranEncTranslation(source, originalAyahs) {
  const db = new DatabaseSync(source.datasetPath, {
    readOnly: true,
  });

  try {
    verifyIntegrity(db);

    const rows = db
      .prepare(
        `
        SELECT
          id,
          sura,
          aya,
          translation,
          footnotes
        FROM translations
        ORDER BY id
      `,
      )
      .all();

    assert(
      rows.length === originalAyahs.length,
      `Translation Ayah count mismatch: ${source.id}`,
    );

    return rows.map((row, index) => {
      const expected = originalAyahs[index];

      assert(
        row.id === expected.id &&
          row.sura === expected.surah_id &&
          row.aya === expected.ayah_number,
        `Translation numbering mismatch at Ayah ${index + 1}`,
      );

      assert(
        isText(row.translation),
        `Invalid translation text at Ayah ${row.id}`,
      );

      assert(
        row.footnotes === null ||
          (typeof row.footnotes === "string" &&
            !row.footnotes.includes("\uFFFD")),
        `Invalid footnotes at Ayah ${row.id}`,
      );

      return {
        ayahId: row.id,
        text: row.translation,
        footnotes: row.footnotes,
      };
    });
  } finally {
    db.close();
  }
}

// --------------------------------------------------
// GENERIC AYAH-KEYED JSON ADAPTER
// --------------------------------------------------

function readAyahKeyedTranslation(buffer, source, originalAyahs) {
  const response = JSON.parse(decodeText(buffer));

  assert(
    response !== null &&
      typeof response === "object" &&
      !Array.isArray(response),
    `Invalid Ayah-keyed dataset structure: ${source.id}`,
  );

  const entries = Object.keys(response);

  assert(
    entries.length === originalAyahs.length,
    `Translation Ayah count mismatch: ${source.id}`,
  );

  // Generate expected Ayah keys from the
  // verified original Arabic Quran.

  const expectedKeys = new Set(
    originalAyahs.map((ayah) => `${ayah.surah_id}:${ayah.ayah_number}`),
  );

  // Reject unexpected Ayah references.

  for (const key of entries) {
    assert(expectedKeys.has(key), `Unexpected Ayah key: ${source.id}, ${key}`);
  }

  // Preserve original Quran ordering and
  // translation text exactly as supplied.

  const records = originalAyahs.map((ayah) => {
    const key = `${ayah.surah_id}:${ayah.ayah_number}`;

    assert(
      Object.hasOwn(response, key),
      `Missing translation: ${source.id}, ${key}`,
    );

    const entry = response[key];

    assert(
      entry !== null && typeof entry === "object" && !Array.isArray(entry),
      `Invalid translation record: ${source.id}, ${key}`,
    );

    // Reject unsupported fields instead of
    // silently discarding additional content.

    const fields = Object.keys(entry);

    assert(
      fields.length === 1 && fields[0] === "t",
      `Unsupported record fields: ${source.id}, ${key}`,
    );

    assert(isText(entry.t), `Invalid translation text: ${source.id}, ${key}`);

    return {
      ayahId: ayah.id,
      text: entry.t,
      footnotes: null,
    };
  });

  assert(
    records.length === source.expectedAyahs,
    `Incomplete translation source: ${source.id}`,
  );

  return records;
}

// --------------------------------------------------
// SOURCE FORMAT ADAPTER REGISTRY
// --------------------------------------------------

const SOURCE_ADAPTERS = new Map([
  ["alquran-cloud-json", readAlQuranCloudTranslation],

  [
    "quranenc-sqlite",
    (_buffer, source, originalAyahs) =>
      readQuranEncTranslation(source, originalAyahs),
  ],

  ["qul-simple-json", readAyahKeyedTranslation],

  ["ayah-keyed-json", readAyahKeyedTranslation],
]);

// --------------------------------------------------
// LOAD AND VALIDATE TRANSLATION SOURCE
// --------------------------------------------------

function loadTranslationSource(source, originalAyahs) {
  console.log(`Loading source: ${source.id}`);

  assert(
    existsSync(source.datasetPath),
    `Dataset not found: ${source.datasetPath}`,
  );

  assert(
    existsSync(source.metadataPath),
    `Metadata not found: ${source.metadataPath}`,
  );

  const buffer = readFileSync(source.datasetPath);

  const actualHash = getHash(buffer);

  assert(
    actualHash === source.sha256,
    `Source fingerprint mismatch: ${source.id}`,
  );

  const metadata = readJson(source.metadataPath);

  verifySourceMetadata(source, metadata, actualHash);

  const adapter = SOURCE_ADAPTERS.get(source.format);

  assert(
    typeof adapter === "function",
    `Unsupported source format: ${source.format}`,
  );

  const records = adapter(buffer, source, originalAyahs);

  assert(
    records.length === source.expectedAyahs,
    `Incomplete translation source: ${source.id}`,
  );

  for (let i = 0; i < records.length; i++) {
    assert(
      records[i].ayahId === originalAyahs[i].id && isText(records[i].text),
      `Invalid normalized record: ${source.id}, Ayah ${i + 1}`,
    );
  }

  const nonemptyFootnotes = records.filter(
    (record) =>
      typeof record.footnotes === "string" &&
      record.footnotes.trim().length > 0,
  ).length;

  assert(
    nonemptyFootnotes === source.expectedFootnotes,
    `Footnotes count mismatch: ${source.id}`,
  );

  assert(
    getHash(readFileSync(source.datasetPath)) === actualHash,
    `Source changed during validation: ${source.id}`,
  );

  console.log(`✅ ${source.id}: fingerprint verified`);

  console.log(`✅ ${source.id}: ${records.length} Ayahs verified`);

  console.log(
    `✅ ${source.id}: ${nonemptyFootnotes} nonempty footnotes verified`,
  );

  return {
    id: source.id,
    records,
    metadata,
    actualHash,
    nonemptyFootnotes,
  };
}

// --------------------------------------------------
// VERIFY EXISTING ARABIC CONTENT
// --------------------------------------------------

function verifyArabicContent(db, originalAyahs) {
  const stored = db
    .prepare(
      `
      SELECT
        id,
        surah_id,
        ayah_number,
        text_arabic
      FROM ayahs
      ORDER BY id
    `,
    )
    .all();

  assert(
    stored.length === originalAyahs.length,
    "Stored Arabic Ayah count mismatch.",
  );

  for (let i = 0; i < stored.length; i++) {
    const actual = stored[i];
    const expected = originalAyahs[i];

    assert(
      actual.id === expected.id &&
        actual.surah_id === expected.surah_id &&
        actual.ayah_number === expected.ayah_number &&
        actual.text_arabic === expected.text_arabic,
      `Arabic content mismatch at Ayah ${i + 1}`,
    );
  }
}

function readParahBoundaries(db) {
  return db
    .prepare(
      `
      SELECT *
      FROM juz
      ORDER BY id
    `,
    )
    .all();
}

// --------------------------------------------------
// CREATE TRANSLATION DATABASE SCHEMA
// --------------------------------------------------

function createContentTables(db) {
  db.exec(`
    CREATE TABLE translation_sources (
      id TEXT PRIMARY KEY NOT NULL,
      language TEXT NOT NULL,
      translator_name TEXT NOT NULL,
      translator_name_urdu TEXT NOT NULL,
      edition TEXT NOT NULL,
      source_provider TEXT NOT NULL,
      source_url TEXT NOT NULL,
      source_sha256 TEXT NOT NULL,
      metadata_json TEXT NOT NULL,

      original_edition_verified INTEGER NOT NULL
        CHECK (original_edition_verified IN (0, 1)),

      redistribution_verified INTEGER NOT NULL
        CHECK (redistribution_verified IN (0, 1)),

      approved_for_public_release INTEGER NOT NULL
        CHECK (approved_for_public_release IN (0, 1))
    );

    CREATE TABLE ayah_translations (
      source_id TEXT NOT NULL,
      ayah_id INTEGER NOT NULL,
      text_translation TEXT NOT NULL,

      PRIMARY KEY (source_id, ayah_id),

      FOREIGN KEY (source_id)
        REFERENCES translation_sources(id),

      FOREIGN KEY (ayah_id)
        REFERENCES ayahs(id)
    );

    CREATE INDEX idx_translation_ayah
      ON ayah_translations(ayah_id);

    CREATE TABLE ayah_translation_footnotes (
      source_id TEXT NOT NULL,
      ayah_id INTEGER NOT NULL,
      text_footnotes TEXT NOT NULL,

      PRIMARY KEY (source_id, ayah_id),

      FOREIGN KEY (source_id, ayah_id)
        REFERENCES ayah_translations(source_id, ayah_id)
    );

    CREATE INDEX idx_translation_footnotes_ayah
      ON ayah_translation_footnotes(ayah_id);
  `);
}

// --------------------------------------------------
// IMPORT TRANSLATION SOURCES
// --------------------------------------------------

function importTranslationSources(db, sources) {
  const insertSource = db.prepare(`
    INSERT INTO translation_sources (
      id,
      language,
      translator_name,
      translator_name_urdu,
      edition,
      source_provider,
      source_url,
      source_sha256,
      metadata_json,
      original_edition_verified,
      redistribution_verified,
      approved_for_public_release
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertTranslation = db.prepare(`
    INSERT INTO ayah_translations (
      source_id,
      ayah_id,
      text_translation
    )
    VALUES (?, ?, ?)
  `);

  const insertFootnote = db.prepare(`
    INSERT INTO ayah_translation_footnotes (
      source_id,
      ayah_id,
      text_footnotes
    )
    VALUES (?, ?, ?)
  `);

  let translationCount = 0;
  let footnoteRecords = 0;
  let nonemptyFootnotes = 0;

  for (const source of sources) {
    const { id, records, metadata, actualHash } = source;

    insertSource.run(
      id,
      metadata.language,
      metadata.translator.name,
      metadata.translator.nameUrdu,
      metadata.edition,
      metadata.source.provider,
      metadata.source.downloadUrl,
      actualHash,
      JSON.stringify(metadata),
      0,
      0,
      0,
    );

    for (const record of records) {
      insertTranslation.run(id, record.ayahId, record.text);

      translationCount++;

      // Preserve exact original footnotes.
      // Empty strings remain unchanged.
      // Null footnotes have no database row.

      if (typeof record.footnotes === "string") {
        insertFootnote.run(id, record.ayahId, record.footnotes);

        footnoteRecords++;

        if (record.footnotes.trim()) {
          nonemptyFootnotes++;
        }
      }
    }

    console.log(`✅ Source imported: ${id}`);
  }

  return {
    translationCount,
    footnoteRecords,
    nonemptyFootnotes,
  };
}

// --------------------------------------------------
// VERIFY ALL IMPORTED TRANSLATIONS
// --------------------------------------------------

function verifyImportedTranslations(db, sources, statistics) {
  for (const source of sources) {
    const { id, records } = source;

    const stored = db
      .prepare(
        `
        SELECT
          t.ayah_id,
          t.text_translation,
          f.text_footnotes

        FROM ayah_translations t

        LEFT JOIN ayah_translation_footnotes f
          ON f.source_id = t.source_id
          AND f.ayah_id = t.ayah_id

        WHERE t.source_id = ?

        ORDER BY t.ayah_id
      `,
      )
      .all(id);

    assert(
      stored.length === records.length,
      `Imported translation count mismatch: ${id}`,
    );

    for (let i = 0; i < stored.length; i++) {
      const actual = stored[i];
      const expected = records[i];

      assert(
        actual.ayah_id === expected.ayahId &&
          actual.text_translation === expected.text &&
          actual.text_footnotes === (expected.footnotes ?? null),
        `Imported content mismatch: ${id}, Ayah ${expected.ayahId}`,
      );
    }

    console.log(
      `✅ ${id}: all ${records.length} translations verified unchanged`,
    );
  }

  const sourceCount = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM translation_sources
    `,
    )
    .get().total;

  const translationCount = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM ayah_translations
    `,
    )
    .get().total;

  const footnoteCount = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM ayah_translation_footnotes
    `,
    )
    .get().total;

  const approvedSourceCount = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM translation_sources
      WHERE approved_for_public_release <> 0
    `,
    )
    .get().total;

  const expectedTranslations = sources.reduce(
    (total, source) => total + source.records.length,
    0,
  );

  const expectedFootnotes = sources.reduce(
    (total, source) => total + source.nonemptyFootnotes,
    0,
  );

  assert(sourceCount === sources.length, "Imported source count mismatch.");

  assert(
    translationCount === expectedTranslations &&
      translationCount === statistics.translationCount,
    "Imported translation count mismatch.",
  );

  assert(
    footnoteCount === statistics.footnoteRecords,
    "Imported footnotes count mismatch.",
  );

  assert(
    statistics.nonemptyFootnotes === expectedFootnotes,
    "Nonempty footnotes count mismatch.",
  );

  assert(approvedSourceCount === 0, "Unexpected public release approval.");

  console.log(`✅ ${expectedFootnotes} nonempty footnotes preserved unchanged`);
}

// --------------------------------------------------
// UPDATE DATABASE METADATA
// --------------------------------------------------

function updateDatabaseMetadata(
  db,
  registry,
  sources,
  statistics,
  tafseerStatistics,
  tafseerSources,
) {
  const updateMetadata = db.prepare(`
    INSERT INTO dataset_metadata (
      key,
      value
    )
    VALUES (?, ?)

    ON CONFLICT(key)
    DO UPDATE SET value = excluded.value
  `);

  const values = {
    content_version: String(registry.schemaVersion),

    schema_version: String(registry.schemaVersion),

    content_revision: String(registry.contentRevision),

    registry_version: String(registry.registryVersion),

    source_registry_sha256: registry.registryHash,

    build_type: "development_only",

    public_release_approved: "false",

    translation_source_count: String(sources.length),

    translation_ayah_count: String(statistics.translationCount),

    translation_footnote_record_count: String(statistics.footnoteRecords),

    translation_nonempty_footnote_count: String(statistics.nonemptyFootnotes),

    tafseer_storage_format: "blob",

    tafseer_compression: "deflate-raw",

    tafseer_compression_version: "1",

    tafseer_text_encoding: "utf-8",

    tafseer_source_count: String(tafseerStatistics.sourceCount),

    tafseer_note_count: String(tafseerStatistics.noteCount),

    tafseer_ayah_link_count: String(tafseerStatistics.linkCount),

    tafseer_supplementary_note_count: String(
      tafseerStatistics.supplementaryNoteCount,
    ),

    // Number of distinct source/Ayah pairs,
    // not the total number of Tafseer notes.

    tafseer_ayah_count: String(
      tafseerSources.reduce(
        (total, source) => total + source.statistics.ayahsWithNotes,
        0,
      ),
    ),
  };

  for (const [key, value] of Object.entries(values)) {
    updateMetadata.run(key, value);
  }
}

// --------------------------------------------------
// CHECK EXISTING OUTPUT DATABASE
// --------------------------------------------------

function verifyReplacementAllowed(registry) {
  if (!existsSync(OUTPUT_PATH)) {
    return;
  }

  assert(
    process.argv.includes("--replace"),
    "Database already exists. Use --replace for an intentional rebuild.",
  );

  const db = new DatabaseSync(OUTPUT_PATH, {
    readOnly: true,
  });

  try {
    assert(
      getMetadata(db, "build_type") === "development_only",
      "Refusing to replace non-development database.",
    );

    const currentSchema = Number(getMetadata(db, "schema_version"));

    const currentRevision = Number(getMetadata(db, "content_revision"));

    assert(
      isPositiveInteger(currentSchema) && isPositiveInteger(currentRevision),
      "Existing database version metadata is invalid.",
    );

    // Only permit the explicitly reviewed
    // schema version 4 to 5 upgrade.

    // Only permit explicitly reviewed schema upgrades.

    assert(
      currentSchema === registry.schemaVersion ||
        (currentSchema === 4 &&
          registry.schemaVersion === 5 &&
          process.argv.includes("--upgrade-schema-4-to-5")) ||
        (currentSchema === 5 &&
          registry.schemaVersion === 6 &&
          process.argv.includes("--upgrade-schema-5-to-6")),
      "Schema replacement requires an explicitly reviewed upgrade flag.",
    );
    assert(
      registry.contentRevision > currentRevision,
      "Increase contentRevision before replacing existing database.",
    );
  } finally {
    db.close();
  }
}

// --------------------------------------------------
// PERMANENT QURAN DATABASE BUILDER
// --------------------------------------------------

function buildDatabase() {
  console.log("Starting permanent Quran content development build...");

  const registry = loadRegistry();

  const basePath = registry.arabic.baseDatabasePath;

  assert(existsSync(basePath), "Verified Arabic base database not found.");

  verifyReplacementAllowed(registry);

  const previousOutputHash = existsSync(OUTPUT_PATH)
    ? getHash(readFileSync(OUTPUT_PATH))
    : null;

  // Verify original Arabic Quran.

  const originalAyahs = readOriginalQuran(registry.arabic);

  // Load and validate all registered translations.

  const sources = registry.translations.map((source) =>
    loadTranslationSource(source, originalAyahs),
  );

  // Load and validate all registered Tafseers.

  const tafseerSources = registry.tafseers.map((source) =>
    loadTafseerSource(source, originalAyahs),
  );

  mkdirSync(OUTPUT_DIR, {
    recursive: true,
  });

  // Use a unique temporary directory for each build.

  const temporaryDirectory = mkdtempSync(resolve(OUTPUT_DIR, ".quran-build-"));

  const temporaryPath = resolve(temporaryDirectory, "quran-content.dev.tmp.db");

  try {
    const originalBaseHash = getHash(readFileSync(basePath));

    // Never modify the original Arabic base database.

    copyFileSync(basePath, temporaryPath);

    const db = new DatabaseSync(temporaryPath);

    let transactionStarted = false;

    try {
      db.exec("PRAGMA foreign_keys = ON;");

      db.exec("PRAGMA journal_mode = DELETE;");

      verifyIntegrity(db);

      assert(
        getMetadata(db, "content_version") === EXPECTED_BASE_VERSION,
        "Unexpected Arabic base database version.",
      );

      const surahCount = db
        .prepare(
          `
          SELECT COUNT(*) AS total
          FROM surahs
        `,
        )
        .get().total;

      assert(
        surahCount === registry.arabic.expectedSurahs,
        "Base database Surah count mismatch.",
      );

      verifyArabicContent(db, originalAyahs);

      const originalBoundaries = readParahBoundaries(db);

      assert(
        originalBoundaries.length === registry.arabic.expectedJuzs,
        "Base database Parah count mismatch.",
      );

      // Start database transaction.

      db.exec("BEGIN TRANSACTION;");

      transactionStarted = true;

      // Create permanent translation tables.

      createContentTables(db);

      // Import all validated translations.

      const statistics = importTranslationSources(db, sources);

      // Create permanent Tafseer schema.

      createTafseerTables(db);

      // Import all validated Tafseer sources.

      const tafseerStatistics = importTafseerSources(db, tafseerSources);

      // Verify original Tafseer text,
      // source attribution and Ayah mappings.

      verifyImportedTafseers(db, tafseerSources, tafseerStatistics);

      // Update database schema and content metadata.

      updateDatabaseMetadata(
        db,
        registry,
        sources,
        statistics,
        tafseerStatistics,
        tafseerSources,
      );

      // Verify all original translations.

      verifyImportedTranslations(db, sources, statistics);

      // Verify Arabic Quran remains unchanged.

      verifyArabicContent(db, originalAyahs);

      const finalBoundaries = readParahBoundaries(db);

      assert(
        JSON.stringify(finalBoundaries) === JSON.stringify(originalBoundaries),
        "Parah boundaries changed.",
      );

      // Verify database integrity before committing.

      verifyIntegrity(db);

      db.exec("COMMIT;");

      transactionStarted = false;

      // Verify database integrity after committing.

      verifyIntegrity(db);

      console.log(`✅ ${sources.length} translation sources imported`);

      console.log(`✅ ${statistics.translationCount} translations imported`);

      console.log(
        `✅ ${statistics.nonemptyFootnotes} nonempty footnotes imported`,
      );

      console.log(
        `✅ ${tafseerStatistics.sourceCount} Tafseer sources imported`,
      );

      console.log(`✅ ${tafseerStatistics.noteCount} Tafseer notes imported`);

      console.log(
        `✅ ${tafseerStatistics.linkCount} Tafseer Ayah links imported`,
      );

      console.log("✅ Original Arabic text unchanged");

      console.log("✅ All Parah boundaries preserved");

      console.log("✅ Database integrity verified");
    } catch (error) {
      if (transactionStarted) {
        db.exec("ROLLBACK;");
      }

      throw error;
    } finally {
      db.close();
    }

    // Ensure original base database remains unchanged.

    assert(
      getHash(readFileSync(basePath)) === originalBaseHash,
      "Original Arabic database was modified.",
    );

    // Ensure registry was not modified during build.

    assert(
      getHash(readFileSync(REGISTRY_PATH)) === registry.registryHash,
      "Source registry changed during build.",
    );

    // Protect existing output against unexpected changes.

    const currentOutputHash = existsSync(OUTPUT_PATH)
      ? getHash(readFileSync(OUTPUT_PATH))
      : null;

    assert(
      currentOutputHash === previousOutputHash,
      "Output database changed during build.",
    );

    verifyReplacementAllowed(registry);

    // Replace output only after successful validation.

    renameSync(temporaryPath, OUTPUT_PATH);

    const outputHash = getHash(readFileSync(OUTPUT_PATH));

    console.log("✅ Original Arabic database unchanged");

    console.log("✅ Permanent Quran database built successfully");

    console.log("Schema version:", registry.schemaVersion);

    console.log("Content revision:", registry.contentRevision);

    console.log("Database location:", OUTPUT_PATH);

    console.log("Database SHA-256:", outputHash);

    console.log("⚠ Development only — public release approval pending.");
  } finally {
    // Remove temporary build files
    // after success or failure.

    rmSync(temporaryDirectory, {
      recursive: true,
      force: true,
    });
  }
}

// --------------------------------------------------
// EXECUTE PERMANENT BUILDER
// --------------------------------------------------

try {
  buildDatabase();
} catch (error) {
  console.error("❌ Quran content build failed:", error.message);

  process.exitCode = 1;
}
