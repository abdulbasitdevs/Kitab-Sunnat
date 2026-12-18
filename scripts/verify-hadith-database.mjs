import { inflateSync } from "fflate";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import {
  loadHadithBuildPlan,
  verifyHadithDatabaseStructure,
} from "./adapters/hadith-database-builder.mjs";

import {
  HADITH_COMPRESSION_CONFIG,
  decompressHadithText,
} from "./adapters/hadith-compression.mjs";

// =====================================================
// CONFIGURATION
// =====================================================

const DATABASE_FILE = fileURLToPath(
  new URL("../assets/database/hadith-content.dev.r2.db", import.meta.url),
);

// =====================================================
// INDEPENDENT SHA256 VERIFICATION
// =====================================================

function calculateHash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function calculateDatabaseHash() {
  return calculateHash(fs.readFileSync(DATABASE_FILE));
}

function readExpectedHash() {
  const args = process.argv.slice(2);

  assert.equal(args.length, 1, "Provide the expected database SHA256.");

  const expectedHash = args[0];

  assert.match(
    expectedHash,
    /^[a-f0-9]{64}$/u,
    "Invalid expected database SHA256.",
  );

  return expectedHash;
}

// =====================================================
// VERIFY NO SQLITE SIDECAR FILES
// =====================================================

function verifyNoSidecarFiles() {
  for (const suffix of ["-journal", "-wal", "-shm"]) {
    assert.equal(
      fs.existsSync(DATABASE_FILE + suffix),
      false,
      `Unexpected SQLite sidecar: ${suffix}`,
    );
  }
}

// =====================================================
// PREPARE READ-ONLY QUERY STATEMENTS
// =====================================================

function prepareQueries(db) {
  return {
    metadata: db.prepare(`
      SELECT value
      FROM dataset_metadata
      WHERE key = ?;
    `),

    collection: db.prepare(`
      SELECT *
      FROM hadith_collections
      WHERE id = ?;
    `),

    edition: db.prepare(`
      SELECT *
      FROM hadith_editions
      WHERE id = ?;
    `),

    kitab: db.prepare(`
      SELECT *
      FROM hadith_kitabs
      WHERE id = ?;
    `),

    hadith: db.prepare(`
      SELECT *
      FROM hadith_records
      WHERE id = ?;
    `),

    translationSource: db.prepare(`
      SELECT *
      FROM hadith_translation_sources
      WHERE id = ?;
    `),

    translations: db.prepare(`
      SELECT *
      FROM hadith_translations
      WHERE hadith_id = ?;
    `),

    numberings: db.prepare(`
      SELECT
        hadith_id,
        numbering_system,
        number_label
      FROM hadith_numberings
      WHERE hadith_id = ?;
    `),
  };
}

// =====================================================
// VERIFY DATABASE METADATA
// =====================================================

function verifyMetadata(queries, plan) {
  const expectedMetadata = {
    schema_version: plan.registry.schemaVersion,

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
  };

  for (const [key, expected] of Object.entries(expectedMetadata)) {
    assert.equal(
      queries.metadata.get(key)?.value,
      String(expected),
      `Metadata mismatch: ${key}`,
    );
  }

  return Object.keys(expectedMetadata).length;
}

// =====================================================
// VERIFY COLLECTION AND EDITION
// =====================================================

function verifyCollectionAndEdition(queries, snapshot) {
  const source = snapshot.source;

  const collection = queries.collection.get(source.id);

  assert.ok(collection, `Missing collection: ${source.id}`);

  assert.deepEqual(
    { ...collection },
    {
      id: source.id,

      name_arabic: source.name.arabic,
      name_urdu: source.name.urdu,
      name_english: source.name.english,

      author_arabic: source.author?.arabic ?? null,

      author_urdu: source.author?.urdu ?? null,

      author_english: source.author?.english ?? null,

      display_order: source.displayOrder,
    },
  );

  const edition = queries.edition.get(snapshot.editionId);

  assert.ok(edition, `Missing edition: ${snapshot.editionId}`);

  assert.equal(edition.collection_id, source.id);

  assert.equal(edition.edition_name, source.edition.name);

  assert.equal(edition.source_provider, source.edition.sourceProvider);

  assert.equal(edition.source_url, source.edition.sourceUrl);

  assert.equal(edition.display_order, source.edition.displayOrder);

  assert.equal(edition.edition_verified, 0);
  assert.equal(edition.content_audit_complete, 0);
  assert.equal(edition.redistribution_approved, 0);
  assert.equal(edition.approved_for_public_release, 0);

  const metadata = JSON.parse(edition.metadata_json);

  assert.equal(metadata.snapshotId, snapshot.provenance.snapshotId);

  assert.equal(metadata.datasetHash, snapshot.provenance.datasetHash);

  assert.equal(metadata.kitabsSha256, snapshot.provenance.kitabsSha256);

  assert.equal(metadata.hadithsSha256, snapshot.provenance.hadithsSha256);

  assert.equal(
    metadata.verificationReportSha256,
    snapshot.provenance.verificationReportSha256,
  );

  assert.equal(metadata.primaryNumberingSystem, source.numbering.primarySystem);

  assert.equal(metadata.structurallyComplete, true);
  assert.equal(metadata.developmentOnly, true);
}

// =====================================================
// VERIFY TRANSLATOR ATTRIBUTION AND METADATA
// =====================================================

function verifyTranslationSources(queries, snapshot) {
  for (const source of snapshot.source.translations) {
    const row = queries.translationSource.get(source.id);

    assert.ok(row, `Missing translation source: ${source.id}`);

    assert.equal(row.edition_id, snapshot.editionId);
    assert.equal(row.language_code, source.languageCode);
    assert.equal(row.translator_name, source.translatorName);

    assert.equal(row.translator_name_urdu, source.translatorNameUrdu ?? null);

    assert.equal(row.edition_name, source.editionName ?? null);

    assert.equal(row.source_provider, source.sourceProvider);

    assert.equal(row.source_url, source.sourceUrl);
    assert.equal(row.display_order, source.displayOrder);

    assert.equal(row.attribution_verified, 0);
    assert.equal(row.content_audit_complete, 0);
    assert.equal(row.redistribution_approved, 0);
    assert.equal(row.approved_for_public_release, 0);

    const metadata = JSON.parse(row.metadata_json);

    assert.equal(metadata.sourceTranslatorId, source.sourceTranslatorId);

    assert.equal(metadata.recordField, source.recordField);

    assert.equal(metadata.default, source.default === true);

    assert.equal(metadata.developmentOnly, true);
  }
}

// =====================================================
// VERIFY EXACT KITAB RECORDS
// =====================================================

function verifyKitab(queries, expected) {
  const actual = queries.kitab.get(expected.id);

  assert.ok(actual, `Missing Kitab: ${expected.id}`);

  assert.deepEqual(
    { ...actual },
    {
      id: expected.id,

      edition_id: expected.editionId,

      source_kitab_key: expected.sourceKitabKey,

      kitab_number: expected.kitabNumber,

      kitab_arabic: expected.kitabArabic,

      kitab_urdu: expected.kitabUrdu,

      display_order: expected.displayOrder,

      start_hadith_number: expected.startHadithNumber,

      end_hadith_number: expected.endHadithNumber,
    },

    `Kitab mismatch: ${expected.id}`,
  );
}

// =====================================================
// INDEPENDENT BLOB CONTENT VERIFICATION
// =====================================================

function verifyTextBlob({ blob, utf8Bytes, sha256, originalText, context }) {
  assert.ok(
    blob instanceof Uint8Array && blob.byteLength > 0,
    `Invalid SQLite BLOB: ${context}`,
  );

  const original = Buffer.from(originalText, "utf8");

  // Compare stored metadata directly
  // against the original source text.

  assert.equal(utf8Bytes, original.length, `UTF-8 length mismatch: ${context}`);

  assert.equal(
    sha256,
    calculateHash(original),
    `Source SHA256 mismatch: ${context}`,
  );

  // Verify permanent decompression utility.

  const restored = decompressHadithText({
    blob,
    utf8Bytes,
    sha256,
  });

  assert.equal(restored, originalText, `Unicode content mismatch: ${context}`);

  assert.deepEqual(
    Buffer.from(restored, "utf8"),
    original,
    `Binary content mismatch: ${context}`,
  );

  // Independently verify the runtime
  // decompression library.

  const runtimeRestored = Buffer.from(inflateSync(blob));

  assert.deepEqual(
    runtimeRestored,
    original,
    `FFLATE content mismatch: ${context}`,
  );

  assert.equal(
    calculateHash(runtimeRestored),
    sha256,
    `Runtime SHA256 mismatch: ${context}`,
  );

  return {
    originalBytes: original.length,

    compressedBytes: blob.byteLength,
  };
}

// =====================================================
// VERIFY ORIGINAL AND ALTERNATIVE NUMBERINGS
// =====================================================

function verifyNumberings(queries, record) {
  const actual = queries.numberings
    .all(record.id)
    .map((row) =>
      JSON.stringify([row.hadith_id, row.numbering_system, row.number_label]),
    )
    .sort();

  const expected = record.numberings
    .map((numbering) =>
      JSON.stringify([
        numbering.hadithId,
        numbering.numberingSystem,
        numbering.numberLabel,
      ]),
    )
    .sort();

  assert.deepEqual(
    actual,
    expected,
    `Alternative numbering mismatch: ${record.id}`,
  );

  return actual.length;
}

// =====================================================
// VERIFY ONE COMPLETE HADITH RECORD
// =====================================================

function verifyHadith(queries, record, statistics) {
  const actual = queries.hadith.get(record.id);

  assert.ok(actual, `Missing Hadith: ${record.id}`);

  assert.equal(actual.id, record.id);
  assert.equal(actual.edition_id, record.editionId);
  assert.equal(actual.kitab_id, record.kitabId);

  assert.equal(actual.source_record_key, record.sourceRecordKey);

  assert.equal(actual.hadith_number, record.hadithNumber);

  assert.equal(actual.display_order, record.displayOrder);

  assert.equal(actual.source_url, record.sourceUrl ?? null);

  // Verify Arabic content with full Sanad.

  const arabic = verifyTextBlob({
    blob: actual.arabic_with_sanad,

    utf8Bytes: actual.arabic_utf8_bytes,

    sha256: actual.arabic_sha256,

    originalText: record.arabicWithSanad,

    context: `Arabic Hadith ${record.hadithNumber}`,
  });

  statistics.arabicRecords++;

  statistics.arabicOriginalBytes += arabic.originalBytes;

  statistics.arabicCompressedBytes += arabic.compressedBytes;

  statistics.verifiedTextHashes++;
  statistics.exactRoundTrips++;
  statistics.fflateCompatibilityChecks++;

  // Verify every translation associated
  // with the exact Hadith and edition.

  const translations = queries.translations.all(record.id);

  assert.equal(
    translations.length,
    record.translations.length,
    `Translation count mismatch: ${record.id}`,
  );

  const translationMapping = new Map(
    translations.map((row) => [row.translation_source_id, row]),
  );

  for (const expected of record.translations) {
    const row = translationMapping.get(expected.translationSourceId);

    assert.ok(row, `Missing translation: ${record.id}`);

    assert.equal(row.hadith_id, record.id);
    assert.equal(row.edition_id, record.editionId);

    assert.equal(row.source_url, expected.sourceUrl ?? null);

    const translation = verifyTextBlob({
      blob: row.translation_text,

      utf8Bytes: row.translation_utf8_bytes,

      sha256: row.translation_sha256,

      originalText: expected.translationText,

      context: `Translation ${record.hadithNumber}`,
    });

    statistics.translationRecords++;

    statistics.translationOriginalBytes += translation.originalBytes;

    statistics.translationCompressedBytes += translation.compressedBytes;

    statistics.verifiedTextHashes++;
    statistics.exactRoundTrips++;
    statistics.fflateCompatibilityChecks++;
  }

  statistics.numberingRecords += verifyNumberings(queries, record);

  statistics.hadithRecords++;
}

// =====================================================
// MAIN DATABASE VERIFICATION
// =====================================================

function main() {
  const startedAt = Date.now();

  console.log("KITAB-SUNNAT COMPLETE HADITH DATABASE VERIFICATION");

  console.log("MODE: READ-ONLY DEVELOPMENT VERIFICATION");

  const expectedHash = readExpectedHash();

  verifyNoSidecarFiles();

  const originalDatabaseHash = calculateDatabaseHash();

  assert.equal(
    originalDatabaseHash,
    expectedHash,
    "Database SHA256 mismatch before verification.",
  );

  console.log("DATABASE SHA256: MATCH");

  const plan = loadHadithBuildPlan();

  console.log("ORIGINAL SOURCE SNAPSHOTS: PASS");

  const statistics = {
    kitabRecords: 0,
    hadithRecords: 0,
    arabicRecords: 0,
    translationRecords: 0,
    numberingRecords: 0,

    arabicOriginalBytes: 0,
    arabicCompressedBytes: 0,

    translationOriginalBytes: 0,
    translationCompressedBytes: 0,

    verifiedTextHashes: 0,
    exactRoundTrips: 0,
    fflateCompatibilityChecks: 0,
  };

  const db = new DatabaseSync(DATABASE_FILE, { readOnly: true });

  let verification;
  let metadataCount;

  try {
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec("PRAGMA query_only = ON;");

    assert.equal(db.prepare("PRAGMA query_only;").get().query_only, 1);

    console.log("READ-ONLY PROTECTION: ENABLED");

    const queries = prepareQueries(db);

    metadataCount = verifyMetadata(queries, plan);

    console.log("DATABASE METADATA: PASS");

    for (const snapshot of plan.snapshots) {
      verifyCollectionAndEdition(queries, snapshot);

      verifyTranslationSources(queries, snapshot);

      for (const kitab of snapshot.kitabs) {
        verifyKitab(queries, kitab);

        statistics.kitabRecords++;
      }

      console.log("COLLECTION AND EDITION: PASS");
      console.log("TRANSLATION SOURCE METADATA: PASS");

      console.log("VERIFIED KITABS:", snapshot.kitabs.length);

      for (let index = 0; index < snapshot.records.length; index++) {
        const record = snapshot.records[index];

        try {
          verifyHadith(queries, record, statistics);
        } catch (error) {
          throw new Error(`Hadith ${record.hadithNumber}: ${error.message}`, {
            cause: error,
          });
        }

        const completed = index + 1;

        if (completed % 500 === 0 || completed === snapshot.records.length) {
          const percent = ((completed / snapshot.records.length) * 100).toFixed(
            2,
          );

          console.log(
            `[VERIFIED] ${snapshot.collectionId}` +
              ` | ${completed}/${snapshot.records.length}` +
              ` | ${percent}%`,
          );
        }
      }
    }

    // Verify complete table counts,
    // foreign keys, integrity and payload sizes.

    verification = verifyHadithDatabaseStructure(db, plan, statistics);

    assert.equal(statistics.kitabRecords, plan.totals.kitabs);

    assert.equal(statistics.hadithRecords, plan.totals.hadiths);

    assert.equal(statistics.arabicRecords, plan.totals.hadiths);

    assert.equal(statistics.translationRecords, plan.totals.translations);

    assert.equal(statistics.numberingRecords, plan.totals.numberings);

    const expectedTextCount = plan.totals.hadiths + plan.totals.translations;

    assert.equal(statistics.exactRoundTrips, expectedTextCount);

    assert.equal(statistics.verifiedTextHashes, expectedTextCount);

    assert.equal(statistics.fflateCompatibilityChecks, expectedTextCount);
  } finally {
    db.close();
  }

  // Confirm original database unchanged.

  const finalDatabaseHash = calculateDatabaseHash();

  assert.equal(
    finalDatabaseHash,
    originalDatabaseHash,
    "Database file changed during verification.",
  );

  verifyNoSidecarFiles();

  // Revalidate original source snapshots.

  const finalPlan = loadHadithBuildPlan();

  assert.equal(
    finalPlan.registrySha256,
    plan.registrySha256,
    "Source registry changed.",
  );

  assert.deepEqual(
    finalPlan.snapshots.map((snapshot) => snapshot.provenance),
    plan.snapshots.map((snapshot) => snapshot.provenance),
    "Original source snapshots changed.",
  );

  // ===================================================
  // FINAL VERIFICATION SUMMARY
  // ===================================================

  console.log("\nVERIFIED CONTENT STATISTICS");

  console.table(statistics);

  console.log("\nDATABASE STRUCTURE");

  console.table(verification);

  console.log("\nFINAL VERIFICATION SUMMARY");

  console.log("VERIFIED METADATA FIELDS:", metadataCount);

  console.log("VERIFIED KITABS:", statistics.kitabRecords);

  console.log("VERIFIED HADITHS:", statistics.hadithRecords);

  console.log("VERIFIED ARABIC BLOBS:", statistics.arabicRecords);

  console.log("VERIFIED TRANSLATION BLOBS:", statistics.translationRecords);

  console.log("VERIFIED ALTERNATIVE NUMBERINGS:", statistics.numberingRecords);

  console.log("TOTAL EXACT ROUND TRIPS:", statistics.exactRoundTrips);

  console.log("VERIFIED TEXT SHA256 HASHES:", statistics.verifiedTextHashes);

  console.log(
    "FFLATE COMPATIBILITY CHECKS:",
    statistics.fflateCompatibilityChecks,
  );

  console.log("FOREIGN KEY VIOLATIONS:", verification.foreignKeyViolations);

  console.log("SQLITE INTEGRITY:", verification.integrityCheck);

  console.log("ORIGINAL KITAB NUMBERING: PASS");
  console.log("ORIGINAL HADITH NUMBERING: PASS");
  console.log("ARABIC SOURCE COMPARISON: PASS");
  console.log("URDU SOURCE COMPARISON: PASS");
  console.log("BINARY VERIFICATION: PASS");
  console.log("UNICODE VERIFICATION: PASS");
  console.log("SHA256 VERIFICATION: PASS");
  console.log("FFLATE COMPATIBILITY: PASS");

  console.log("DATABASE SHA256:", finalDatabaseHash);

  console.log("DATABASE FILE UNCHANGED: YES");
  console.log("ORIGINAL SOURCES UNCHANGED: YES");
  console.log("SQLITE SIDECAR FILES: NONE");
  console.log("DEVELOPMENT ONLY: YES");
  console.log("SCHOLARLY CONTENT AUDIT: PENDING");
  console.log("PUBLIC RELEASE APPROVED: NO");

  console.log("ELAPSED MILLISECONDS:", Date.now() - startedAt);

  console.log("COMPLETE HADITH DATABASE VERIFICATION: PASS");
}

try {
  main();
} catch (error) {
  console.error("\nCOMPLETE HADITH DATABASE VERIFICATION: FAILED");

  console.error(error.message);

  process.exitCode = 1;
}
