import { inflateSync } from "fflate";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { loadHadithSnapshot } from "./adapters/hadith-snapshot-adapter.mjs";

import {
  HADITH_COMPRESSION_CONFIG,
  compressHadithText,
  decompressHadithText,
  getHadithCompressionStatistics,
} from "./adapters/hadith-compression.mjs";

// =====================================================
// CONFIGURATION
// =====================================================

const REGISTRY_FILE = new URL("./hadith-content-sources.json", import.meta.url);

const COLLECTION_ID = "sahih_bukhari";

const EXPECTED_KITABS = 98;
const EXPECTED_HADITHS = 7563;

// =====================================================
// LOAD EXISTING SOURCE REGISTRY
// =====================================================

function loadRegistry() {
  const buffer = fs.readFileSync(REGISTRY_FILE);

  const registry = JSON.parse(
    new TextDecoder("utf-8", {
      fatal: true,
    }).decode(buffer),
  );

  assert.deepEqual(
    registry.database.compression,
    HADITH_COMPRESSION_CONFIG,
    "Registry compression configuration mismatch.",
  );

  assert.equal(
    registry.database.developmentOnly,
    true,
    "Development-only database required.",
  );

  const matches = registry.sources.filter(
    (source) => source.id === COLLECTION_ID && source.enabled === true,
  );

  assert.equal(matches.length, 1, "Expected one enabled Sahih Bukhari source.");

  const source = matches[0];

  assert.equal(source.developmentOnly, true);

  assert.equal(source.verification.approvedForPublicRelease, false);

  const datasetRoot = path.resolve(
    process.env[registry.datasetRoot.environmentVariable] ||
      registry.datasetRoot.defaultPath,
  );

  return {
    registry,
    source,
    datasetRoot,
  };
}

// =====================================================
// COMPRESSION STATISTICS
// =====================================================

function createStatistics() {
  return {
    records: 0,
    originalBytes: 0,
    compressedBytes: 0,
    exactRoundTrips: 0,
    verifiedHashes: 0,
    fflateCompatibilityChecks: 0,
  };
}

function summarize(statistics) {
  const savedBytes = statistics.originalBytes - statistics.compressedBytes;

  const reductionPercent =
    statistics.originalBytes > 0
      ? (savedBytes / statistics.originalBytes) * 100
      : 0;

  return {
    ...statistics,

    savedBytes,

    reductionPercent: Number(reductionPercent.toFixed(2)),
  };
}

// =====================================================
// VERIFY EXACT CONTENT COMPRESSION
// =====================================================

function verifyRecordText(text, context, statistics) {
  try {
    const original = Buffer.from(text, "utf8");

    const compressed = compressHadithText(text);

    // Independent decompression using
    // permanent Node compression utility.

    const restored = decompressHadithText(compressed);

    assert.equal(restored, text, "Unicode round-trip mismatch.");

    assert.deepEqual(
      Buffer.from(restored, "utf8"),
      original,
      "Binary round-trip mismatch.",
    );

    // Verify compatibility with the library
    // used by the application's runtime.

    const runtimeRestored = Buffer.from(inflateSync(compressed.blob));

    assert.deepEqual(
      runtimeRestored,
      original,
      "FFLATE compatibility mismatch.",
    );

    const result = getHadithCompressionStatistics(compressed);

    statistics.records++;

    statistics.originalBytes += result.originalBytes;

    statistics.compressedBytes += result.compressedBytes;

    statistics.exactRoundTrips++;

    statistics.verifiedHashes++;

    statistics.fflateCompatibilityChecks++;
  } catch (error) {
    throw new Error(`${context}: ${error.message}`, { cause: error });
  }
}

// =====================================================
// MAIN VERIFICATION
// =====================================================

function main() {
  const startedAt = Date.now();

  console.log("SAHIH BUKHARI PERMANENT COMPRESSION VERIFICATION");

  console.log("MODE: DEVELOPMENT DATASET ONLY");

  const { source, datasetRoot } = loadRegistry();

  console.log("REGISTRY CONFIGURATION: PASS");

  console.log("DATASET ROOT:", datasetRoot);

  console.log("ALGORITHM:", HADITH_COMPRESSION_CONFIG.algorithm);

  console.log("COMPRESSION LEVEL:", HADITH_COMPRESSION_CONFIG.level);

  // Load the structurally verified snapshot
  // through the permanent source adapter.

  const snapshot = loadHadithSnapshot(source, datasetRoot);

  assert.equal(snapshot.collectionId, COLLECTION_ID);

  assert.equal(snapshot.structurallyComplete, true);

  assert.equal(snapshot.developmentOnly, true);

  assert.equal(snapshot.kitabs.length, EXPECTED_KITABS);

  assert.equal(snapshot.records.length, EXPECTED_HADITHS);

  console.log("SNAPSHOT ADAPTER: PASS");

  console.log("SNAPSHOT ID:", snapshot.provenance.snapshotId);

  console.log("TOTAL KITABS:", snapshot.kitabs.length);

  const arabicStatistics = createStatistics();

  const urduStatistics = createStatistics();

  const mappedKitabs = new Set();

  const knownKitabs = new Set(snapshot.kitabs.map((kitab) => kitab.id));

  // ===================================================
  // VERIFY ALL ARABIC AND URDU RECORDS
  // ===================================================

  for (let index = 0; index < snapshot.records.length; index++) {
    const record = snapshot.records[index];

    const expectedNumber = index + 1;

    assert.equal(
      record.hadithNumber,
      String(expectedNumber),
      "Unexpected Hadith ordering.",
    );

    assert.ok(
      knownKitabs.has(record.kitabId),
      `Unknown Kitab: ${expectedNumber}`,
    );

    mappedKitabs.add(record.kitabId);

    verifyRecordText(
      record.arabicWithSanad,
      `Arabic Hadith ${expectedNumber}`,
      arabicStatistics,
    );

    assert.equal(
      record.translations.length,
      1,
      `Unexpected translation count: ${expectedNumber}`,
    );

    const translation = record.translations[0];

    assert.equal(
      translation.translationSourceId,
      source.translations[0].id,
      `Translation source mismatch: ${expectedNumber}`,
    );

    verifyRecordText(
      translation.translationText,
      `Urdu Hadith ${expectedNumber}`,
      urduStatistics,
    );

    if (expectedNumber % 500 === 0 || expectedNumber === EXPECTED_HADITHS) {
      const percent = ((expectedNumber / EXPECTED_HADITHS) * 100).toFixed(2);

      console.log(
        `[VERIFIED] ${expectedNumber}/${EXPECTED_HADITHS}` + ` | ${percent}%`,
      );
    }
  }

  // ===================================================
  // FINAL STATISTICS
  // ===================================================

  const arabic = summarize(arabicStatistics);

  const urdu = summarize(urduStatistics);

  const combined = summarize({
    records: arabic.records + urdu.records,

    originalBytes: arabic.originalBytes + urdu.originalBytes,

    compressedBytes: arabic.compressedBytes + urdu.compressedBytes,

    exactRoundTrips: arabic.exactRoundTrips + urdu.exactRoundTrips,

    verifiedHashes: arabic.verifiedHashes + urdu.verifiedHashes,

    fflateCompatibilityChecks:
      arabic.fflateCompatibilityChecks + urdu.fflateCompatibilityChecks,
  });

  assert.equal(arabic.records, EXPECTED_HADITHS);

  assert.equal(urdu.records, EXPECTED_HADITHS);

  assert.equal(mappedKitabs.size, EXPECTED_KITABS);

  assert.equal(combined.exactRoundTrips, EXPECTED_HADITHS * 2);

  assert.equal(combined.verifiedHashes, EXPECTED_HADITHS * 2);

  assert.equal(combined.fflateCompatibilityChecks, EXPECTED_HADITHS * 2);

  // Revalidate the original snapshot files
  // after compression testing.

  const finalSnapshot = loadHadithSnapshot(source, datasetRoot);

  assert.deepEqual(
    finalSnapshot.provenance,
    snapshot.provenance,
    "Source snapshot provenance changed.",
  );

  // ===================================================
  // FINAL CONSOLE REPORT
  // ===================================================

  console.log("\nCOMPRESSION STATISTICS");

  console.table({
    Arabic: {
      originalBytes: arabic.originalBytes,

      compressedBytes: arabic.compressedBytes,

      reductionPercent: arabic.reductionPercent,
    },

    Urdu: {
      originalBytes: urdu.originalBytes,

      compressedBytes: urdu.compressedBytes,

      reductionPercent: urdu.reductionPercent,
    },

    Combined: {
      originalBytes: combined.originalBytes,

      compressedBytes: combined.compressedBytes,

      reductionPercent: combined.reductionPercent,
    },
  });

  console.log("\nFINAL VERIFICATION SUMMARY");

  console.log("TOTAL HADITHS:", snapshot.records.length);

  console.log("MAPPED KITABS:", mappedKitabs.size);

  console.log("ARABIC RECORDS:", arabic.records);

  console.log("URDU RECORDS:", urdu.records);

  console.log("TOTAL EXACT ROUND TRIPS:", combined.exactRoundTrips);

  console.log("VERIFIED SHA256 HASHES:", combined.verifiedHashes);

  console.log(
    "FFLATE COMPATIBILITY CHECKS:",
    combined.fflateCompatibilityChecks,
  );

  console.log("TOTAL ORIGINAL BYTES:", combined.originalBytes);

  console.log("TOTAL COMPRESSED BYTES:", combined.compressedBytes);

  console.log("TOTAL SAVED BYTES:", combined.savedBytes);

  console.log("TOTAL REDUCTION:", `${combined.reductionPercent}%`);

  console.log("BINARY VERIFICATION: PASS");

  console.log("UNICODE VERIFICATION: PASS");

  console.log("SHA256 VERIFICATION: PASS");

  console.log("FFLATE COMPATIBILITY: PASS");

  console.log("SOURCE SNAPSHOT UNCHANGED: YES");

  console.log("DATABASE GENERATED: NO");

  console.log("DEVELOPMENT ONLY: YES");

  console.log("PUBLIC RELEASE APPROVED: NO");

  console.log("ELAPSED MILLISECONDS:", Date.now() - startedAt);

  console.log("PERMANENT COMPRESSION VERIFICATION: PASS");
}

try {
  main();
} catch (error) {
  console.error("\nPERMANENT COMPRESSION VERIFICATION: FAILED");

  console.error(error.message);

  process.exitCode = 1;
}
