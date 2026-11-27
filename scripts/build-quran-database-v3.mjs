import { createHash } from "node:crypto";

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
} from "node:fs";

import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Existing verified Quran database.

const V2_PATH = resolve(ROOT, "assets/database/quran-content-v2.db");

// Original Arabic Quran dataset.

const QURAN_PATH = resolve(ROOT, "datasets/quran/quran-uthmani.txt");

// Maududi Urdu translation dataset.

const TRANSLATION_PATH = resolve(
  ROOT,
  "datasets/quran/translations/urdu/ur.maududi.json",
);

const METADATA_PATH = resolve(
  ROOT,
  "datasets/quran/translations/urdu/ur.maududi.metadata.json",
);

// Development-only database output.

const OUTPUT_DIR = resolve(ROOT, "assets/database");

const OUTPUT_PATH = resolve(OUTPUT_DIR, "quran-content-v3.dev.db");

const TEMP_PATH = resolve(OUTPUT_DIR, "quran-content-v3.dev.tmp.db");

const EXPECTED_QURAN_HASH =
  "7F30C647331A61100EBF24A80507DC0FCDD9F2DF97F1312B5B2DFCB982A7F326";

const EXPECTED_TRANSLATION_HASH =
  "9d6a5cff39fedca030ae7212239afaa5ff470c05082e64eae002ce759ff97e19";

const SOURCE_ID = "urdu_maududi";

// Validation helpers.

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

// Read and verify original Arabic Quran.

function readOriginalQuran() {
  const buffer = readFileSync(QURAN_PATH);

  assert(
    getHash(buffer).toUpperCase() === EXPECTED_QURAN_HASH,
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

  assert(records.length === 6236, "Original Quran Ayah count mismatch.");

  console.log("✅ Original Quran fingerprint verified");

  return records;
}

// Read and validate Urdu translation.

function readTranslation(originalAyahs) {
  const buffer = readFileSync(TRANSLATION_PATH);

  const actualHash = getHash(buffer);

  assert(
    actualHash === EXPECTED_TRANSLATION_HASH,
    "Translation fingerprint mismatch.",
  );

  const response = JSON.parse(decodeText(buffer));

  const metadata = readJson(METADATA_PATH);

  assert(metadata.id === SOURCE_ID, "Translation metadata ID mismatch.");

  assert(
    metadata.dataset.sha256.toLowerCase() === actualHash,
    "Translation metadata fingerprint mismatch.",
  );

  assert(
    metadata.licensing.approvedForPublicRelease === false,
    "Review public release approval separately.",
  );

  assert(response.status === "OK", "Invalid translation API status.");

  assert(
    response.data.edition.identifier === "ur.maududi",
    "Unexpected translation edition.",
  );

  assert(
    response.data.edition.language === "ur",
    "Unexpected translation language.",
  );

  assert(
    response.data.edition.type === "translation",
    "Unexpected content type.",
  );

  const surahs = response.data.surahs;

  assert(
    Array.isArray(surahs) && surahs.length === 114,
    "Translation Surah count mismatch.",
  );

  const records = [];

  for (let i = 0; i < surahs.length; i++) {
    const surah = surahs[i];

    assert(surah.number === i + 1, "Translation Surah sequence mismatch.");

    assert(Array.isArray(surah.ayahs), "Missing translation Ayahs.");

    const expectedCount = originalAyahs.filter(
      (ayah) => ayah.surah_id === surah.number,
    ).length;

    assert(
      surah.ayahs.length === expectedCount,
      `Translation Ayah count mismatch in Surah ${surah.number}.`,
    );

    for (const ayah of surah.ayahs) {
      const expected = originalAyahs[records.length];

      assert(
        expected &&
          ayah.number === expected.id &&
          surah.number === expected.surah_id &&
          ayah.numberInSurah === expected.ayah_number,
        `Translation numbering mismatch at ${ayah.number}.`,
      );

      assert(isText(ayah.text), `Invalid translation text at ${ayah.number}.`);

      records.push({
        ayahId: expected.id,
        text: ayah.text,
      });
    }
  }

  assert(records.length === 6236, "Incomplete translation dataset.");

  console.log("✅ Translation fingerprint verified");
  console.log("✅ All 114 translation Surahs verified");
  console.log("✅ All 6236 translation Ayahs verified");

  return {
    records,
    metadata,
    actualHash,
  };
}

// Verify existing Arabic content.

function verifyArabicContent(db, originalAyahs) {
  const stored = db
    .prepare(
      `
    SELECT id, surah_id, ayah_number, text_arabic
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
      `Arabic content mismatch at Ayah ${i + 1}.`,
    );
  }
}

// Verify database integrity.

function verifyIntegrity(db) {
  const integrity = db.prepare("PRAGMA integrity_check").get();

  assert(
    integrity.integrity_check === "ok",
    "Database integrity check failed.",
  );

  const violations = db.prepare("PRAGMA foreign_key_check").all();

  assert(violations.length === 0, "Database foreign key violations detected.");
}

// Read existing Parah boundaries.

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

// Create new Quran content tables.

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

    CREATE TABLE tafseer_sources (
      id TEXT PRIMARY KEY NOT NULL,
      language TEXT NOT NULL,
      book_name TEXT NOT NULL,
      author_name TEXT NOT NULL,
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

    CREATE TABLE ayah_tafseers (
      source_id TEXT NOT NULL,
      ayah_id INTEGER NOT NULL,
      text_tafseer TEXT NOT NULL,

      PRIMARY KEY (source_id, ayah_id),

      FOREIGN KEY (source_id)
        REFERENCES tafseer_sources(id),

      FOREIGN KEY (ayah_id)
        REFERENCES ayahs(id)
    );

    CREATE INDEX idx_tafseer_ayah
      ON ayah_tafseers(ayah_id);
  `);
}

// Build Quran database V3.

function buildDatabase() {
  console.log("Starting Quran database V3 development build...");

  assert(existsSync(V2_PATH), "Verified Quran V2 database not found.");

  assert(
    !existsSync(OUTPUT_PATH),
    "V3 database already exists. Review before rebuilding.",
  );

  const originalAyahs = readOriginalQuran();

  const { records, metadata, actualHash } = readTranslation(originalAyahs);

  mkdirSync(OUTPUT_DIR, {
    recursive: true,
  });

  if (existsSync(TEMP_PATH)) {
    rmSync(TEMP_PATH);
  }

  const originalV2Hash = getHash(readFileSync(V2_PATH));

  // Copy V2 without modifying original database.

  copyFileSync(V2_PATH, TEMP_PATH);

  const db = new DatabaseSync(TEMP_PATH);

  let transactionStarted = false;

  try {
    db.exec("PRAGMA foreign_keys = ON;");

    verifyIntegrity(db);

    const version = db
      .prepare(
        `
      SELECT value
      FROM dataset_metadata
      WHERE key = 'content_version'
    `,
      )
      .get();

    assert(version?.value === "2", "Unexpected base database version.");

    const surahCount = db
      .prepare(
        `
      SELECT COUNT(*) AS total
      FROM surahs
    `,
      )
      .get();

    assert(surahCount.total === 114, "Base database Surah count mismatch.");

    verifyArabicContent(db, originalAyahs);

    const originalBoundaries = readParahBoundaries(db);

    assert(
      originalBoundaries.length === 30,
      "Base database Parah count mismatch.",
    );

    db.exec("BEGIN TRANSACTION;");
    transactionStarted = true;

    createContentTables(db);

    // Import translation source metadata.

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

    insertSource.run(
      SOURCE_ID,
      "ur",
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

    // Import all Urdu translations.

    const insertTranslation = db.prepare(`
      INSERT INTO ayah_translations (
        source_id,
        ayah_id,
        text_translation
      )
      VALUES (?, ?, ?)
    `);

    for (const record of records) {
      insertTranslation.run(SOURCE_ID, record.ayahId, record.text);
    }

    // Update database version and build metadata.

    const updateMetadata = db.prepare(`
      INSERT INTO dataset_metadata (
        key,
        value
      )
      VALUES (?, ?)
      ON CONFLICT(key)
      DO UPDATE SET value = excluded.value
    `);

    updateMetadata.run("content_version", "3");

    updateMetadata.run("build_type", "development_only");

    updateMetadata.run("public_release_approved", "false");

    updateMetadata.run("translation_source_count", "1");

    updateMetadata.run("translation_ayah_count", "6236");

    updateMetadata.run("tafseer_source_count", "0");

    updateMetadata.run("tafseer_ayah_count", "0");

    // Verify every imported translation.

    const storedTranslations = db
      .prepare(
        `
      SELECT ayah_id, text_translation
      FROM ayah_translations
      WHERE source_id = ?
      ORDER BY ayah_id
    `,
      )
      .all(SOURCE_ID);

    assert(
      storedTranslations.length === 6236,
      "Imported translation count mismatch.",
    );

    for (let i = 0; i < storedTranslations.length; i++) {
      const actual = storedTranslations[i];
      const expected = records[i];

      assert(
        actual.ayah_id === expected.ayahId &&
          actual.text_translation === expected.text,
        `Imported translation mismatch at Ayah ${expected.ayahId}.`,
      );
    }

    // Verify Arabic Quran remains unchanged.

    verifyArabicContent(db, originalAyahs);

    // Verify existing Parah boundaries remain unchanged.

    const finalBoundaries = readParahBoundaries(db);

    assert(
      JSON.stringify(finalBoundaries) === JSON.stringify(originalBoundaries),
      "Parah boundaries changed.",
    );

    // Final database integrity verification.

    verifyIntegrity(db);

    db.exec("COMMIT;");
    transactionStarted = false;

    console.log("✅ Maududi translation source imported");
    console.log("✅ All 6236 Urdu translations imported");
    console.log("✅ Original Arabic text unchanged");
    console.log("✅ All 30 Parah boundaries preserved");
    console.log("✅ Translation text preserved unchanged");
    console.log("✅ Database integrity verified");
  } catch (error) {
    if (transactionStarted) {
      db.exec("ROLLBACK;");
    }

    throw error;
  } finally {
    db.close();
  }

  // Verify original V2 database was not modified.

  assert(
    getHash(readFileSync(V2_PATH)) === originalV2Hash,
    "Original V2 database was modified.",
  );

  renameSync(TEMP_PATH, OUTPUT_PATH);

  console.log("✅ Original V2 database unchanged");
  console.log("✅ Quran database V3 built successfully");
  console.log("Database location:", OUTPUT_PATH);

  console.log("⚠ Development only — public release approval pending.");
}

// Execute builder.

try {
  buildDatabase();
} catch (error) {
  if (existsSync(TEMP_PATH)) {
    rmSync(TEMP_PATH);
  }

  console.error("❌ Quran database V3 build failed:", error.message);

  process.exitCode = 1;
}
