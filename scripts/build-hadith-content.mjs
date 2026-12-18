import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import {
  loadHadithBuildPlan,
  populateHadithDatabase,
  verifyHadithDatabaseStructure,
} from "./adapters/hadith-database-builder.mjs";

// =====================================================
// CONFIGURATION
// =====================================================

const PROJECT_ROOT = fileURLToPath(new URL("../", import.meta.url));

const DEVELOPMENT_DATABASE_PATH = "assets/database/hadith-content.dev.r7.db";

const OUTPUT_FILE = path.resolve(PROJECT_ROOT, DEVELOPMENT_DATABASE_PATH);

// =====================================================
// FILE VERIFICATION HELPERS
// =====================================================

function calculateFileSha256(filePath) {
  return createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function validateBuildMode() {
  const args = process.argv.slice(2);

  assert.deepEqual(
    args,
    ["--development"],
    "Only explicit --development builds are supported.",
  );
}

function validateOutputPath(plan) {
  assert.equal(
    plan.registry.database.developmentPath,
    DEVELOPMENT_DATABASE_PATH,
    "Unexpected database output path.",
  );

  assert.equal(
    plan.registry.database.developmentOnly,
    true,
    "Development-only database required.",
  );

  assert.equal(plan.developmentOnly, true);

  assert.equal(plan.approvedForPublicRelease, false);

  assert.equal(
    fs.existsSync(OUTPUT_FILE),
    false,
    "Development database already exists. Overwriting is disabled.",
  );

  const outputDirectory = path.dirname(OUTPUT_FILE);

  assert.ok(
    fs.statSync(outputDirectory).isDirectory(),
    "Database output directory does not exist.",
  );
}

// =====================================================
// VERIFY NO SQLITE SIDECAR FILES REMAIN
// =====================================================

function verifyNoSidecarFiles(databasePath) {
  const suffixes = ["-journal", "-wal", "-shm"];

  for (const suffix of suffixes) {
    assert.equal(
      fs.existsSync(databasePath + suffix),
      false,
      `Unexpected SQLite sidecar: ${suffix}`,
    );
  }
}

// =====================================================
// VERIFY PERSISTENT DATABASE METADATA
// =====================================================

function verifyMetadata(db, plan) {
  const statement = db.prepare(`
    SELECT value
    FROM dataset_metadata
    WHERE key = ?;
  `);

  const expected = {
    schema_version: String(plan.registry.schemaVersion),

    registry_version: String(plan.registry.registryVersion),

    registry_sha256: plan.registrySha256,

    content_revision: String(plan.registry.contentRevision),

    compression_algorithm: "deflate-raw",

    compression_level: "9",

    storage_format: "blob",

    text_encoding: "utf-8",

    development_only: "1",

    content_audit_complete: "0",

    redistribution_approved: "0",

    public_release_approved: "0",

    hadith_count: String(plan.totals.hadiths),

    kitab_count: String(plan.totals.kitabs),

    translation_count: String(plan.totals.translations),
  };

  for (const [key, value] of Object.entries(expected)) {
    assert.equal(
      statement.get(key)?.value,
      value,
      `Database metadata mismatch: ${key}`,
    );
  }
}

// =====================================================
// REOPEN DATABASE IN READ-ONLY MODE
// =====================================================

function verifySavedDatabase(databasePath, plan, statistics) {
  const db = new DatabaseSync(databasePath, {
    readOnly: true,
  });

  try {
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec("PRAGMA query_only = ON;");

    assert.equal(
      db.prepare("PRAGMA query_only;").get().query_only,
      1,
      "Read-only query protection failed.",
    );

    const verification = verifyHadithDatabaseStructure(db, plan, statistics);

    verifyMetadata(db, plan);

    return verification;
  } finally {
    db.close();
  }
}

// =====================================================
// TEMPORARY FILE CLEANUP
// =====================================================

function cleanupTemporaryFiles(temporaryFile) {
  // Only remove files belonging to this build run.
  // Never delete an existing published database.

  const files = [
    temporaryFile + "-journal",
    temporaryFile + "-wal",
    temporaryFile + "-shm",
    temporaryFile,
  ];

  for (const file of files) {
    try {
      fs.unlinkSync(file);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.warn("Temporary file cleanup warning:", file, error.message);
      }
    }
  }
}

// =====================================================
// PERMANENT DEVELOPMENT DATABASE BUILD
// =====================================================

function main() {
  const startedAt = Date.now();

  console.log("KITAB-SUNNAT HADITH DATABASE BUILD");

  console.log("MODE: DEVELOPMENT ONLY");

  validateBuildMode();

  const plan = loadHadithBuildPlan();

  console.log("BUILD PLAN: PASS");

  validateOutputPath(plan);

  console.log("OUTPUT PATH: VERIFIED");

  console.table(plan.totals);

  // Temporary database stays in the same directory
  // and follows the existing .dev.*.db ignore pattern.

  const temporaryFile = path.join(
    path.dirname(OUTPUT_FILE),
    `hadith-content.dev.${randomUUID()}.db`,
  );

  let ownsTemporaryFile = false;

  try {
    // Reserve a unique file exclusively.

    const descriptor = fs.openSync(temporaryFile, "wx");

    ownsTemporaryFile = true;

    fs.closeSync(descriptor);

    console.log("TEMPORARY DATABASE:", temporaryFile);

    let result;

    const db = new DatabaseSync(temporaryFile);

    try {
      db.exec("PRAGMA foreign_keys = ON;");

      const journalMode = db
        .prepare("PRAGMA journal_mode = DELETE;")
        .get().journal_mode;

      assert.equal(journalMode, "delete", "Unexpected SQLite journal mode.");

      db.exec("PRAGMA synchronous = FULL;");

      result = populateHadithDatabase(db, plan, {
        onProgress: ({ collectionId, completed, total }) => {
          const percentage = ((completed / total) * 100).toFixed(2);

          console.log(
            `[IMPORTED] ${collectionId}` +
              ` | ${completed}/${total}` +
              ` | ${percentage}%`,
          );
        },
      });
    } finally {
      db.close();
    }

    console.log("DATABASE POPULATION: PASS");
    console.log("DATABASE CONNECTION CLOSED: YES");

    verifyNoSidecarFiles(temporaryFile);

    // Reopen the actual disk file independently.

    const verification = verifySavedDatabase(
      temporaryFile,
      plan,
      result.statistics,
    );

    console.log("READ-ONLY REOPEN: PASS");
    console.log("PERSISTENT STRUCTURE: PASS");
    console.log("DATASET METADATA: PASS");

    verifyNoSidecarFiles(temporaryFile);

    const databaseBytes = fs.statSync(temporaryFile).size;

    assert.ok(databaseBytes > 0, "Generated database is empty.");

    const databaseSha256 = calculateFileSha256(temporaryFile);

    // Publish without overwriting an existing file.
    // Hard-link creation fails if the destination
    // already exists.

    fs.linkSync(temporaryFile, OUTPUT_FILE);

    console.log("DATABASE PUBLICATION: PASS");

    const statistics = result.statistics;

    const originalContentBytes =
      statistics.arabicOriginalBytes + statistics.translationOriginalBytes;

    const compressedContentBytes =
      statistics.arabicCompressedBytes + statistics.translationCompressedBytes;

    const contentReduction = (
      ((originalContentBytes - compressedContentBytes) / originalContentBytes) *
      100
    ).toFixed(2);

    // =================================================
    // FINAL BUILD SUMMARY
    // =================================================

    console.log("\nDATABASE RECORD COUNTS");

    console.table(verification);

    console.log("\nDATABASE STORAGE STATISTICS");

    console.table({
      originalContentBytes,
      compressedContentBytes,

      contentReduction: `${contentReduction}%`,

      databaseBytes,

      databaseMegabytes: Number((databaseBytes / 1000000).toFixed(2)),

      databaseMebibytes: Number((databaseBytes / 1048576).toFixed(2)),
    });

    console.log("\nFINAL BUILD SUMMARY");

    console.log("SCHEMA VERSION:", verification.schemaVersion);

    console.log("CONTENT REVISION:", plan.registry.contentRevision);

    console.log("TOTAL COLLECTIONS:", verification.collections);

    console.log("TOTAL KITABS:", verification.kitabs);

    console.log("TOTAL HADITHS:", verification.hadiths);

    console.log("TOTAL TRANSLATIONS:", verification.translations);

    console.log("FOREIGN KEY VIOLATIONS:", verification.foreignKeyViolations);

    console.log("SQLITE INTEGRITY:", verification.integrityCheck);

    console.log("DATABASE SHA256:", databaseSha256);

    console.log("DATABASE SIZE BYTES:", databaseBytes);

    console.log("DATABASE REOPEN VERIFIED: YES");

    console.log("SQLITE SIDECAR FILES: NONE");

    console.log("EXISTING DATABASE OVERWRITTEN: NO");

    console.log(
      "SAHIH MUSLIM IMPORTED:",
      plan.snapshots.some(
        (snapshot) => snapshot.collectionId === "sahih_muslim",
      )
        ? "YES"
        : "NO",
    );

    console.log("DEVELOPMENT ONLY: YES");

    console.log("PUBLIC RELEASE APPROVED: NO");

    console.log("DATABASE SAVED:", OUTPUT_FILE);

    console.log("ELAPSED MILLISECONDS:", Date.now() - startedAt);

    console.log("PERMANENT HADITH DATABASE BUILD: PASS");
  } finally {
    if (ownsTemporaryFile) {
      cleanupTemporaryFiles(temporaryFile);
    }
  }
}

try {
  main();
} catch (error) {
  console.error("\nPERMANENT HADITH DATABASE BUILD: FAILED");

  console.error(error.message);

  process.exitCode = 1;
}
