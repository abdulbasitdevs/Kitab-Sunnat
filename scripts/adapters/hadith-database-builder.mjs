import { loadMuwattaSnapshot } from "./muwatta-yahya.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { HADITH_SCHEMA_VERSION, createHadithSchema } from "./hadith-schema.mjs";

import { loadHadithSnapshot } from "./hadith-snapshot-adapter.mjs";

import {
  HADITH_COMPRESSION_CONFIG,
  compressHadithText,
  decompressHadithText,
} from "./hadith-compression.mjs";

// =====================================================
// CONFIGURATION
// =====================================================

const REGISTRY_FILE = new URL(
  "../hadith-content-sources.json",
  import.meta.url,
);

// Only structurally complete sources explicitly
// permitted for current local development testing.

const DEVELOPMENT_SOURCE_ALLOWLIST = new Set([
  "sahih_bukhari",
  "sahih_muslim",
  "sunan_abu_dawood",
  "sunan_ibn_majah",
  "sunan_nasai",
  "jami_tirmidhi",
  "muwatta_malik_yahya",
]);

// =====================================================
// HELPERS
// =====================================================

function calculateHash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function validatePositiveInteger(value, context) {
  assert.ok(
    Number.isSafeInteger(value) && value > 0,
    `Invalid positive integer: ${context}`,
  );
}

function createInsertStatement(db, table, columns) {
  const placeholders = columns.map(() => "?").join(", ");

  return db.prepare(
    `INSERT INTO ${table} (${columns.join(", ")})
     VALUES (${placeholders});`,
  );
}

// =====================================================
// DEVELOPMENT SOURCE VALIDATION
// =====================================================

function validateDevelopmentSource(source) {
  assert.ok(
    DEVELOPMENT_SOURCE_ALLOWLIST.has(source.id),
    `Source not allowed for development import: ${source.id}`,
  );

  assert.equal(source.enabled, true);

  assert.equal(source.developmentOnly, true);

  assert.equal(source.verification.structurallyComplete, true);

  assert.equal(source.verification.approvedForPublicRelease, false);

  assert.equal(source.verification.redistributionApproved, false);

  for (const translation of source.translations) {
    assert.equal(translation.verification.approvedForPublicRelease, false);

    assert.equal(translation.verification.redistributionApproved, false);
  }
}

// =====================================================
// LOAD VERIFIED BUILD PLAN
// =====================================================

export function loadHadithBuildPlan() {
  const registryBuffer = fs.readFileSync(REGISTRY_FILE);

  const registry = JSON.parse(
    new TextDecoder("utf-8", {
      fatal: true,
    }).decode(registryBuffer),
  );

  assert.equal(registry.registryVersion, 1, "Unsupported registry version.");

  assert.equal(
    registry.schemaVersion,
    HADITH_SCHEMA_VERSION,
    "Registry and SQLite schema versions differ.",
  );

  validatePositiveInteger(registry.contentRevision, "Content revision");

  assert.equal(
    registry.database.developmentOnly,
    true,
    "Only development database builds are supported.",
  );

  assert.deepEqual(
    registry.database.compression,
    HADITH_COMPRESSION_CONFIG,
    "Compression configuration mismatch.",
  );

  const datasetRoot = path.resolve(
    process.env[registry.datasetRoot.environmentVariable] ||
      registry.datasetRoot.defaultPath,
  );

  const sources = registry.sources.filter((source) => source.enabled === true);

  assert.ok(sources.length > 0, "No enabled Hadith sources.");

  const collectionIds = new Set();
  const editionIds = new Set();
  const translationSourceIds = new Set();

  const snapshots = [];

  const totals = {
    collections: 0,
    editions: 0,
    kitabs: 0,
    hadiths: 0,
    translationSources: 0,
    translations: 0,
    numberings: 0,
  };

  for (const source of sources) {
    validateDevelopmentSource(source);

    assert.ok(
      !collectionIds.has(source.id),
      `Duplicate collection: ${source.id}`,
    );

    assert.ok(
      !editionIds.has(source.edition.id),
      `Duplicate edition: ${source.edition.id}`,
    );

    collectionIds.add(source.id);

    editionIds.add(source.edition.id);

    for (const translation of source.translations) {
      assert.ok(
        !translationSourceIds.has(translation.id),
        `Duplicate translation source: ${translation.id}`,
      );

      translationSourceIds.add(translation.id);
    }

    const snapshot =
      source.id === "muwatta_malik_yahya"
        ? loadMuwattaSnapshot(source, datasetRoot)
        : loadHadithSnapshot(source, datasetRoot);

    assert.equal(snapshot.structurallyComplete, true);

    assert.equal(snapshot.developmentOnly, true);

    assert.equal(snapshot.independentContentAuditComplete, false);

    assert.equal(snapshot.redistributionApproved, false);

    assert.equal(snapshot.kitabs.length, source.expectedKitabCount);

    assert.equal(snapshot.records.length, source.expectedHadithCount);

    snapshots.push(snapshot);

    totals.collections++;
    totals.editions++;

    totals.kitabs += snapshot.kitabs.length;

    totals.hadiths += snapshot.records.length;

    totals.translationSources += source.translations.length;

    for (const record of snapshot.records) {
      totals.translations += record.translations.length;

      totals.numberings += record.numberings.length;
    }
  }

  return {
    registry,

    registrySha256: calculateHash(registryBuffer),

    datasetRoot,

    snapshots,

    totals,

    developmentOnly: true,

    approvedForPublicRelease: false,
  };
}

// =====================================================
// PREPARE DATABASE INSERT STATEMENTS
// =====================================================

function prepareStatements(db) {
  return {
    metadata: createInsertStatement(db, "dataset_metadata", ["key", "value"]),

    collection: createInsertStatement(db, "hadith_collections", [
      "id",
      "name_arabic",
      "name_urdu",
      "name_english",
      "author_arabic",
      "author_urdu",
      "author_english",
      "display_order",
    ]),

    edition: createInsertStatement(db, "hadith_editions", [
      "id",
      "collection_id",
      "edition_name",
      "source_provider",
      "source_url",
      "metadata_json",
      "display_order",
      "edition_verified",
      "content_audit_complete",
      "redistribution_approved",
      "approved_for_public_release",
    ]),

    kitab: createInsertStatement(db, "hadith_kitabs", [
      "id",
      "edition_id",
      "source_kitab_key",
      "kitab_number",
      "kitab_arabic",
      "kitab_urdu",
      "display_order",
      "start_hadith_number",
      "end_hadith_number",
    ]),

    hadith: createInsertStatement(db, "hadith_records", [
      "id",
      "edition_id",
      "kitab_id",
      "source_record_key",
      "hadith_number",
      "display_order",
      "arabic_with_sanad",
      "arabic_utf8_bytes",
      "arabic_sha256",
      "source_url",
      "grade",
      "grade_by",
      "muwatta_json",
    ]),

    translationSource: createInsertStatement(db, "hadith_translation_sources", [
      "id",
      "edition_id",
      "language_code",
      "translator_name",
      "translator_name_urdu",
      "edition_name",
      "source_provider",
      "source_url",
      "metadata_json",
      "display_order",
      "attribution_verified",
      "content_audit_complete",
      "redistribution_approved",
      "approved_for_public_release",
    ]),

    translation: createInsertStatement(db, "hadith_translations", [
      "hadith_id",
      "edition_id",
      "translation_source_id",
      "translation_text",
      "translation_utf8_bytes",
      "translation_sha256",
      "source_url",
    ]),

    numbering: createInsertStatement(db, "hadith_numberings", [
      "hadith_id",
      "numbering_system",
      "number_label",
    ]),
  };
}

// =====================================================
// INSERT COLLECTION AND EDITION
// =====================================================

function insertCollectionAndEdition(statements, snapshot) {
  const source = snapshot.source;

  statements.collection.run(
    source.id,
    source.name.arabic,
    source.name.urdu,
    source.name.english,
    source.author?.arabic ?? null,
    source.author?.urdu ?? null,
    source.author?.english ?? null,
    source.displayOrder,
  );

  const editionMetadata = {
    snapshotId: snapshot.provenance.snapshotId,

    datasetHash: snapshot.provenance.datasetHash,

    kitabsSha256: snapshot.provenance.kitabsSha256,

    hadithsSha256: snapshot.provenance.hadithsSha256,

    verificationReportSha256: snapshot.provenance.verificationReportSha256,

    primaryNumberingSystem: source.numbering.primarySystem,

    structurallyComplete: true,

    developmentOnly: true,
  };

  statements.edition.run(
    source.edition.id,
    source.id,
    source.edition.name,
    source.edition.sourceProvider,
    source.edition.sourceUrl,
    JSON.stringify(editionMetadata),
    source.edition.displayOrder,

    // Development builds must not claim
    // scholarly or distribution approval.

    0,
    0,
    0,
    0,
  );
}

// =====================================================
// INSERT TRANSLATION SOURCES
// =====================================================

function insertTranslationSources(statements, snapshot) {
  const source = snapshot.source;

  for (const translation of source.translations) {
    const metadata = {
      sourceTranslatorId: translation.sourceTranslatorId,

      recordField: translation.recordField,

      default: translation.default === true,

      developmentOnly: true,
    };

    statements.translationSource.run(
      translation.id,
      snapshot.editionId,
      translation.languageCode,
      translation.translatorName,
      translation.translatorNameUrdu ?? null,
      translation.editionName ?? null,
      translation.sourceProvider,
      translation.sourceUrl,
      JSON.stringify(metadata),
      translation.displayOrder,

      // Approval flags remain disabled.

      0,
      0,
      0,
      0,
    );
  }
}

// =====================================================
// INSERT CANONICAL KITAB RECORDS
// =====================================================

function insertKitabs(statements, snapshot) {
  for (const kitab of snapshot.kitabs) {
    statements.kitab.run(
      kitab.id,
      kitab.editionId,
      kitab.sourceKitabKey,
      kitab.kitabNumber,
      kitab.kitabArabic,
      kitab.kitabUrdu,
      kitab.displayOrder,
      kitab.startHadithNumber,
      kitab.endHadithNumber,
    );
  }
}

// =====================================================
// INSERT COMPRESSED HADITH CONTENT
// =====================================================

function insertHadithRecords(statements, snapshot, statistics, onProgress) {
  const total = snapshot.records.length;

  for (let index = 0; index < total; index++) {
    const record = snapshot.records[index];

    const arabic = record.arabicWithSanad == null
      ? null
      : compressHadithText(record.arabicWithSanad);

    statements.hadith.run(
      record.id,
      record.editionId,
      record.kitabId,
      record.sourceRecordKey,
      record.hadithNumber,
      record.displayOrder,
      arabic?.blob ?? null,
      arabic?.utf8Bytes ?? null,
      arabic?.sha256 ?? null,

      // No fabricated individual source URL.

      record.sourceUrl ?? null,

      record.grade ?? null,
      record.gradeBy ?? null,

      snapshot.collectionId === "muwatta_malik_yahya"
        ? JSON.stringify({
            missing: record.missing ?? false,
            status: record.status ?? null,
            parts: record.parts ?? [],
            urduSource: record.urduSource ?? null,
          })
        : null,
    );

    if (arabic) statistics.arabicRecords++;

    statistics.arabicOriginalBytes += arabic?.utf8Bytes ?? 0;

    statistics.arabicCompressedBytes += arabic?.blob.byteLength ?? 0;

    for (const translation of record.translations) {
      const compressed = compressHadithText(translation.translationText);

      statements.translation.run(
        record.id,
        record.editionId,
        translation.translationSourceId,
        compressed.blob,
        compressed.utf8Bytes,
        compressed.sha256,
        translation.sourceUrl ?? null,
      );

      statistics.translationRecords++;

      statistics.translationOriginalBytes += compressed.utf8Bytes;

      statistics.translationCompressedBytes += compressed.blob.byteLength;
    }

    for (const numbering of record.numberings) {
      assert.equal(
        numbering.hadithId,
        record.id,
        "Alternative numbering relationship mismatch.",
      );

      statements.numbering.run(
        record.id,
        numbering.numberingSystem,
        numbering.numberLabel,
      );

      statistics.numberingRecords++;
    }

    const completed = index + 1;

    if (completed % 500 === 0 || completed === total) {
      onProgress?.({
        collectionId: snapshot.collectionId,
        completed,
        total,
      });
    }
  }
}

// =====================================================
// INSERT PERMANENT DATASET METADATA
// =====================================================

function insertMetadata(statements, plan, statistics) {
  const metadata = {
    registry_version: plan.registry.registryVersion,

    registry_sha256: plan.registrySha256,

    content_revision: plan.registry.contentRevision,

    compression_algorithm: HADITH_COMPRESSION_CONFIG.algorithm,

    compression_version: HADITH_COMPRESSION_CONFIG.version,

    compression_level: HADITH_COMPRESSION_CONFIG.level,

    text_encoding: HADITH_COMPRESSION_CONFIG.encoding,

    storage_format: HADITH_COMPRESSION_CONFIG.format,

    development_only: "1",

    content_audit_complete: "0",

    redistribution_approved: "0",

    public_release_approved: "0",

    collection_count: plan.totals.collections,

    edition_count: plan.totals.editions,

    kitab_count: plan.totals.kitabs,

    hadith_count: plan.totals.hadiths,

    translation_source_count: plan.totals.translationSources,

    translation_count: plan.totals.translations,

    numbering_count: plan.totals.numberings,

    arabic_original_bytes: statistics.arabicOriginalBytes,

    arabic_compressed_bytes: statistics.arabicCompressedBytes,

    translation_original_bytes: statistics.translationOriginalBytes,

    translation_compressed_bytes: statistics.translationCompressedBytes,

    source_provenance_json: JSON.stringify(
      plan.snapshots.map((snapshot) => ({
        collectionId: snapshot.collectionId,

        editionId: snapshot.editionId,

        snapshotId: snapshot.provenance.snapshotId,

        datasetHash: snapshot.provenance.datasetHash,

        verificationReportSha256: snapshot.provenance.verificationReportSha256,
      })),
    ),
  };

  // schema_version is already inserted
  // by createHadithSchema().

  for (const [key, value] of Object.entries(metadata)) {
    statements.metadata.run(key, String(value));
  }
}

// =====================================================
// DATABASE STRUCTURE VERIFICATION
// =====================================================

export function verifyHadithDatabaseStructure(db, plan, statistics) {
  const tables = {
    collections: "hadith_collections",
    editions: "hadith_editions",
    kitabs: "hadith_kitabs",
    hadiths: "hadith_records",
    translationSources: "hadith_translation_sources",
    translations: "hadith_translations",
    numberings: "hadith_numberings",
  };

  const actual = {};

  for (const [key, table] of Object.entries(tables)) {
    actual[key] = db
      .prepare(`SELECT COUNT(*) AS count FROM ${table};`)
      .get().count;
  }

  assert.deepEqual(
    actual,
    plan.totals,
    "Database record counts differ from build plan.",
  );

  const version = db.prepare("PRAGMA user_version;").get().user_version;

  assert.equal(
    version,
    HADITH_SCHEMA_VERSION,
    "Unexpected database schema version.",
  );

  const foreignKeysEnabled = db
    .prepare("PRAGMA foreign_keys;")
    .get().foreign_keys;

  assert.equal(foreignKeysEnabled, 1, "SQLite foreign keys are disabled.");

  const foreignKeyViolations = db.prepare("PRAGMA foreign_key_check;").all();

  assert.equal(
    foreignKeyViolations.length,
    0,
    "Foreign key violations detected.",
  );

  const integrityRows = db.prepare("PRAGMA integrity_check;").all();

  assert.equal(integrityRows.length, 1);

  assert.equal(
    integrityRows[0].integrity_check,
    "ok",
    "SQLite integrity check failed.",
  );

  const arabicPayload = db
    .prepare(
      `
    SELECT
      COALESCE(SUM(length(arabic_with_sanad)), 0)
        AS compressedBytes,

      COALESCE(SUM(arabic_utf8_bytes), 0)
        AS originalBytes

    FROM hadith_records;
  `,
    )
    .get();

  const translationPayload = db
    .prepare(
      `
    SELECT
      COALESCE(SUM(length(translation_text)), 0)
        AS compressedBytes,

      COALESCE(SUM(translation_utf8_bytes), 0)
        AS originalBytes

    FROM hadith_translations;
  `,
    )
    .get();

  assert.equal(arabicPayload.compressedBytes, statistics.arabicCompressedBytes);

  assert.equal(arabicPayload.originalBytes, statistics.arabicOriginalBytes);

  assert.equal(
    translationPayload.compressedBytes,
    statistics.translationCompressedBytes,
  );

  assert.equal(
    translationPayload.originalBytes,
    statistics.translationOriginalBytes,
  );

  // Verify every stored Arabic and Urdu BLOB
  // against the original normalized source text.

  const readArabic = db.prepare(`
    SELECT
      arabic_with_sanad AS blob,
      arabic_utf8_bytes AS utf8Bytes,
      arabic_sha256 AS sha256,
      grade,
      grade_by AS gradeBy
    FROM hadith_records
    WHERE id = ?;
  `);

  const readTranslation = db.prepare(`
    SELECT
      translation_text AS blob,
      translation_utf8_bytes AS utf8Bytes,
      translation_sha256 AS sha256
    FROM hadith_translations
    WHERE hadith_id = ?
      AND translation_source_id = ?;
  `);

  let losslessRoundTrips = 0;
  let gradeRecords = 0;

  for (const snapshot of plan.snapshots) {
    for (const record of snapshot.records) {
      const arabic = readArabic.get(record.id);

      assert.ok(arabic);

      assert.equal(
        arabic.blob === null ? null : decompressHadithText(arabic),
        record.arabicWithSanad,
        `Persisted Arabic mismatch: ${record.id}`,
      );

      assert.equal(
        arabic.grade,
        record.grade ?? null,
      );

      assert.equal(
        arabic.gradeBy,
        record.gradeBy ?? null,
      );

      if (arabic.grade !== null) {
        gradeRecords++;
      }

      if (arabic.blob !== null) losslessRoundTrips++;

      for (const translation of record.translations) {
        const saved = readTranslation.get(
          record.id,
          translation.translationSourceId,
        );

        assert.ok(saved);

        assert.equal(
          decompressHadithText(saved),
          translation.translationText,
          `Persisted translation mismatch: ${record.id}`,
        );

        losslessRoundTrips++;
      }
    }
  }

  assert.equal(
    losslessRoundTrips,
    statistics.arabicRecords + plan.totals.translations,
  );

  const approvedEditions = db
    .prepare(
      `
    SELECT COUNT(*) AS count
    FROM hadith_editions
    WHERE approved_for_public_release = 1;
  `,
    )
    .get().count;

  const approvedTranslations = db
    .prepare(
      `
    SELECT COUNT(*) AS count
    FROM hadith_translation_sources
    WHERE approved_for_public_release = 1;
  `,
    )
    .get().count;

  assert.equal(approvedEditions, 0);
  assert.equal(approvedTranslations, 0);

  const metadata = db.prepare(`
    SELECT value
    FROM dataset_metadata
    WHERE key = ?;
  `);

  assert.equal(metadata.get("development_only")?.value, "1");

  assert.equal(metadata.get("public_release_approved")?.value, "0");

  return {
    ...actual,

    losslessRoundTrips,
    gradeRecords,

    schemaVersion: version,

    foreignKeysEnabled: true,

    foreignKeyViolations: foreignKeyViolations.length,

    integrityCheck: "ok",

    approvedEditions,

    approvedTranslations,

    developmentOnly: true,

    structurallyVerified: true,
  };
}

// =====================================================
// PERMANENT HADITH DATABASE BUILD FUNCTION
// =====================================================

export function populateHadithDatabase(db, plan, { onProgress } = {}) {
  assert.equal(plan.developmentOnly, true);

  assert.equal(plan.approvedForPublicRelease, false);

  const existingTables = db
    .prepare(
      `
    SELECT COUNT(*) AS count
    FROM sqlite_schema
    WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%';
  `,
    )
    .get().count;

  assert.equal(existingTables, 0, "Builder requires a new empty database.");

  // Create the permanent normalized schema.

  createHadithSchema(db);

  const statements = prepareStatements(db);

  const statistics = {
    arabicRecords: 0,

    translationRecords: 0,

    numberingRecords: 0,

    arabicOriginalBytes: 0,

    arabicCompressedBytes: 0,

    translationOriginalBytes: 0,

    translationCompressedBytes: 0,
  };

  db.exec("BEGIN IMMEDIATE;");

  try {
    for (const snapshot of plan.snapshots) {
      validateDevelopmentSource(snapshot.source);

      insertCollectionAndEdition(statements, snapshot);

      insertTranslationSources(statements, snapshot);

      insertKitabs(statements, snapshot);

      insertHadithRecords(statements, snapshot, statistics, onProgress);
    }

    insertMetadata(statements, plan, statistics);

    const verification = verifyHadithDatabaseStructure(db, plan, statistics);

    db.exec("COMMIT;");

    return {
      statistics,

      verification,

      developmentOnly: true,

      approvedForPublicRelease: false,
    };
  } catch (error) {
    db.exec("ROLLBACK;");

    throw error;
  }
}
