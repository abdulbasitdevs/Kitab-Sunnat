import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// =====================================================
// CONFIGURATION
// =====================================================

const PROJECT_ROOT = process.cwd();

const REGISTRY_FILE = "scripts/hadith-content-sources.json";

const COLLECTION_ID = "sunan_abu_dawood";

const EDITION_ID = "sunan_abu_dawood_iub";

const TRANSLATOR_ID = "urdu_abdul_rahman_farewai";

const ABU_DAWOOD = "الإمام أبو داود";

const ALBANI = "الشيخ محمد ناصر الدين الألباني";

const EXPECTED_HADITHS = 5274;

const EXPECTED_KITABS = 52;

const EXPECTED_HADITH_HASH =
  "c8135e1e7234d1dd66668261ece38c5a8950fab444c72b7482b0686156b7d348";

// =====================================================
// HELPERS
// =====================================================

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function readJson(buffer) {
  return JSON.parse(
    new TextDecoder("utf-8", {
      fatal: true,
    }).decode(buffer),
  );
}

function isText(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.isWellFormed() &&
    !value.includes("\uFFFD") &&
    !value.includes("\u0000")
  );
}

function replaceOnce(text, oldCode, newCode, label) {
  const first = text.indexOf(oldCode);

  assert(first !== -1, `Existing code anchor missing: ${label}`);

  assert(
    text.indexOf(oldCode, first + oldCode.length) === -1,
    `Duplicate code anchor: ${label}`,
  );

  return text.slice(0, first) + newCode + text.slice(first + oldCode.length);
}

const changes = [];

function preparePatch(relativePath, patches) {
  const filename = path.resolve(PROJECT_ROOT, relativePath);

  const original = fs.readFileSync(filename);

  let text = original.toString("utf8").replace(/\r\n/g, "\n");

  for (const [oldCode, newCode, label] of patches) {
    text = replaceOnce(text, oldCode, newCode, label);
  }

  changes.push({
    relativePath,
    filename,
    original,
    updated: text,
  });
}

// =====================================================
// MAIN
// =====================================================

function main() {
  const registryBuffer = fs.readFileSync(REGISTRY_FILE);

  const registry = readJson(registryBuffer);

  assert.equal(registry.schemaVersion, 1);

  assert.equal(registry.contentRevision, 2);

  assert.equal(registry.registryVersion, 1);

  assert.deepEqual(
    registry.sources.map((source) => source.id),
    ["sahih_bukhari", "sahih_muslim"],
  );

  assert.equal(
    fs.existsSync("assets/database/hadith-content.dev.r3.db"),
    false,
    "Revision 3 database already exists.",
  );

  const datasetRoot = path.resolve(
    process.env[registry.datasetRoot.environmentVariable] ||
      registry.datasetRoot.defaultPath,
  );

  const collectionDirectory = path.join(datasetRoot, "Sunan Abu Dawood JSON");

  // ===================================================
  // VERIFY CANONICAL SOURCE JSON
  // ===================================================

  const kitabsBuffer = fs.readFileSync(
    path.join(collectionDirectory, "kitabs.json"),
  );

  const hadithsBuffer = fs.readFileSync(
    path.join(collectionDirectory, "hadiths.json"),
  );

  const originalReportBuffer = fs.readFileSync(
    path.join(collectionDirectory, "reports", "final-validation-report.json"),
  );

  const kitabs = readJson(kitabsBuffer);

  const hadiths = readJson(hadithsBuffer);

  const originalReport = readJson(originalReportBuffer);

  const kitabsHash = sha256(kitabsBuffer);

  const hadithsHash = sha256(hadithsBuffer);

  assert.equal(
    hadithsHash,
    EXPECTED_HADITH_HASH,
    "Canonical Hadith SHA256 mismatch.",
  );

  assert.equal(originalReport.sha256, hadithsHash);

  assert.equal(originalReport.technicalValidation, "PASS");

  assert.equal(originalReport.productionApproved, false);

  assert.equal(kitabs.length, EXPECTED_KITABS);

  assert.equal(hadiths.length, EXPECTED_HADITHS);

  const kitabMap = new Map();

  let nextNumber = 1;

  for (const kitab of kitabs) {
    assert(!kitabMap.has(kitab.kitabId));

    assert(isText(kitab.kitabArabic));
    assert(isText(kitab.kitabUrdu));

    assert.equal(kitab.startHadithNumber, nextNumber);

    assert(
      Number.isInteger(kitab.endHadithNumber) &&
        kitab.endHadithNumber >= nextNumber,
    );

    kitabMap.set(kitab.kitabId, kitab);

    nextNumber = kitab.endHadithNumber + 1;
  }

  assert.equal(nextNumber, EXPECTED_HADITHS + 1);

  let imamAbuDawood = 0;
  let sheikhAlbani = 0;
  let ungraded = 0;

  for (let index = 0; index < hadiths.length; index++) {
    const record = hadiths[index];

    assert.equal(record.hadithNumber, index + 1);

    const kitab = kitabMap.get(record.kitabId);

    assert(kitab);

    assert(
      record.hadithNumber >= kitab.startHadithNumber &&
        record.hadithNumber <= kitab.endHadithNumber,
    );

    assert(isText(record.arabicWithSanad));

    assert(isText(record.urduWithoutSanad));

    assert.equal(record.grade === null, record.gradeBy === null);

    if (record.grade === null) {
      ungraded++;
    } else {
      assert(isText(record.grade));

      if (record.gradeBy === ABU_DAWOOD) {
        imamAbuDawood++;
      } else if (record.gradeBy === ALBANI) {
        sheikhAlbani++;
      } else {
        throw new Error(`Unexpected grading authority: ${record.hadithNumber}`);
      }
    }
  }

  assert.equal(imamAbuDawood, 58);

  assert.equal(sheikhAlbani, 5118);

  assert.equal(ungraded, 98);

  console.log("CANONICAL SOURCE VERIFICATION: PASS");

  // ===================================================
  // PREPARE IMMUTABLE DEVELOPMENT SNAPSHOT
  // ===================================================

  const datasetHash = sha256(
    Buffer.from(
      JSON.stringify({
        kitabs: kitabsHash,
        hadiths: hadithsHash,
      }),
      "utf8",
    ),
  );

  const snapshotId = `development-5274-${datasetHash.slice(0, 16)}`;

  const snapshotRelativePath = `Sunan Abu Dawood JSON/snapshots/${snapshotId}`;

  const snapshotDirectory = path.join(datasetRoot, snapshotRelativePath);

  assert(
    !fs.existsSync(snapshotDirectory),
    "Development snapshot already exists.",
  );

  const files = {
    kitabs: {
      name: "kitabs.json",
      bytes: kitabsBuffer.length,
      sha256: kitabsHash,
    },

    hadiths: {
      name: "hadiths.json",
      bytes: hadithsBuffer.length,
      sha256: hadithsHash,
    },
  };

  const verificationReport = {
    schemaVersion: 1,

    collectionId: COLLECTION_ID,

    snapshotId,

    datasetHash,

    translatorId: TRANSLATOR_ID,

    structurallyComplete: true,

    developmentOnly: true,

    expectedKitabCount: EXPECTED_KITABS,

    actualKitabCount: kitabs.length,

    expectedHadithCount: EXPECTED_HADITHS,

    validHadithCount: hadiths.length,

    missingHadithCount: 0,

    invalidHadithCount: 0,

    missingHadithNumbers: [],

    invalidHadithRecords: [],

    imamAbuDawood,

    sheikhAlbani,

    ungraded,

    originalCanonicalSha256: hadithsHash,

    sourceValidationReportSha256: sha256(originalReportBuffer),

    independentContentAuditComplete: false,

    scholarlyGradingReviewComplete: false,

    completeUrduSanadRemovalVerified: false,

    redistributionApproved: false,

    approvedForPublicRelease: false,

    files: {
      "kitabs.json": files.kitabs,
      "hadiths.json": files.hadiths,
    },
  };

  // ===================================================
  // PREPARE SOURCE REGISTRY
  // ===================================================

  registry.schemaVersion = 2;

  registry.contentRevision = 3;

  registry.database.developmentPath =
    "assets/database/hadith-content.dev.r3.db";

  registry.sources.push({
    id: COLLECTION_ID,

    enabled: true,

    developmentOnly: true,

    format: "normalized-hadith-snapshot-json",

    displayOrder: 3,

    name: {
      arabic: "سنن أبي داود",
      urdu: "سنن ابوداؤد",
      english: "Sunan Abu Dawood",
    },

    author: {
      arabic: "سليمان بن الأشعث السجستاني",
      urdu: "امام سلیمان بن اشعث سجستانی",
      english: "Sulayman ibn al-Ashath al-Sijistani",
    },

    edition: {
      id: EDITION_ID,

      name: "Islamic Urdu Books Digital Dataset",

      sourceProvider: "Islamic Urdu Books",

      sourceUrl: "https://islamicurdubooks.com/",

      displayOrder: 1,
    },

    snapshot: {
      id: snapshotId,

      directory: snapshotRelativePath,

      datasetHash,

      reportSchemaVersion: 1,

      verificationReport: "verification-report.json",

      files,
    },

    expectedKitabCount: EXPECTED_KITABS,

    expectedHadithCount: EXPECTED_HADITHS,

    numbering: {
      primarySystem: "source_original",

      profile: "continuous-integer",

      firstHadithNumber: 1,

      lastHadithNumber: EXPECTED_HADITHS,
    },

    translations: [
      {
        id: `${EDITION_ID}_${TRANSLATOR_ID}`,

        sourceTranslatorId: TRANSLATOR_ID,

        languageCode: "ur",

        translatorName: "Dr. Abdul Rahman Farewai",

        translatorNameUrdu: "ڈاکٹر عبدالرحمٰن فریوائی",

        sourceProvider: "Islamic Urdu Books",

        sourceUrl: "https://islamicurdubooks.com/",

        recordField: "urduWithoutSanad",

        expectedHadithCount: EXPECTED_HADITHS,

        displayOrder: 1,

        default: true,

        verification: {
          attributionVerified: false,

          contentAuditComplete: false,

          redistributionApproved: false,

          approvedForPublicRelease: false,
        },
      },
    ],

    contentOptions: {
      includeArabicWithSanad: true,

      includeUrduWithoutFullSanad: false,

      includeAlternativeNumberings: false,

      includeCommentary: true,
    },

    verification: {
      structurallyComplete: true,

      editionVerified: false,

      contentAuditComplete: false,

      redistributionApproved: false,

      approvedForPublicRelease: false,
    },
  });

  // ===================================================
  // PATCH 1: SQLITE SCHEMA
  // ===================================================

  preparePatch("scripts/adapters/hadith-schema.mjs", [
    [
      "export const HADITH_SCHEMA_VERSION = 1;",

      "export const HADITH_SCHEMA_VERSION = 2;",

      "Schema version",
    ],

    [
      `    source_url TEXT,

    CHECK (length(trim(source_record_key)) > 0),`,

      `    source_url TEXT,

    grade TEXT,
    grade_by TEXT,

    CHECK (
      (grade IS NULL AND grade_by IS NULL)
      OR (
        grade IS NOT NULL
        AND grade_by IS NOT NULL
        AND length(trim(grade)) > 0
        AND length(trim(grade_by)) > 0
      )
    ),

    CHECK (length(trim(source_record_key)) > 0),`,

      "Hadith grading columns",
    ],
  ]);

  // ===================================================
  // PATCH 2: SNAPSHOT ADAPTER
  // ===================================================

  preparePatch("scripts/adapters/hadith-snapshot-adapter.mjs", [
    [
      `    const numberings = normalizeAlternativeNumberings(raw, source, hadithId);`,

      `    const numberings = normalizeAlternativeNumberings(raw, source, hadithId);

    let grade = null;
    let gradeBy = null;

    if (source.id === "sunan_abu_dawood") {
      assert(
        Object.hasOwn(raw, "grade") &&
          Object.hasOwn(raw, "gradeBy"),
        \`Missing grading fields: \${expectedNumber}\`,
      );

      grade = raw.grade;
      gradeBy = raw.gradeBy;

      assert(
        (grade === null && gradeBy === null) ||
          (
            isText(grade) &&
            isText(gradeBy) &&
            [
              "الإمام أبو داود",
              "الشيخ محمد ناصر الدين الألباني",
            ].includes(gradeBy)
          ),
        \`Invalid grading attribution: \${expectedNumber}\`,
      );
    }`,

      "Normalize grading",
    ],

    [
      `      arabicWithSanad: raw.arabicWithSanad,

      translations:`,

      `      arabicWithSanad: raw.arabicWithSanad,

      grade,
      gradeBy,

      translations:`,

      "Preserve grading fields",
    ],
  ]);

  // ===================================================
  // PATCH 3: DATABASE BUILDER
  // ===================================================

  preparePatch("scripts/adapters/hadith-database-builder.mjs", [
    [
      `const DEVELOPMENT_SOURCE_ALLOWLIST = new Set(["sahih_bukhari", "sahih_muslim"]);`,

      `const DEVELOPMENT_SOURCE_ALLOWLIST = new Set([
  "sahih_bukhari",
  "sahih_muslim",
  "sunan_abu_dawood",
]);`,

      "Development source allowlist",
    ],

    [
      `      "arabic_sha256",
      "source_url",`,

      `      "arabic_sha256",
      "source_url",
      "grade",
      "grade_by",`,

      "Grading insert columns",
    ],

    [
      `      // No fabricated individual source URL.

      record.sourceUrl ?? null,
    );`,

      `      // No fabricated individual source URL.

      record.sourceUrl ?? null,

      record.grade ?? null,
      record.gradeBy ?? null,
    );`,

      "Insert exact grading values",
    ],

    [
      `  const approvedEditions = db`,

      `  // Verify every stored Arabic and Urdu BLOB
  // against the original normalized source text.

  const readArabic = db.prepare(\`
    SELECT
      arabic_with_sanad AS blob,
      arabic_utf8_bytes AS utf8Bytes,
      arabic_sha256 AS sha256,
      grade,
      grade_by AS gradeBy
    FROM hadith_records
    WHERE id = ?;
  \`);

  const readTranslation = db.prepare(\`
    SELECT
      translation_text AS blob,
      translation_utf8_bytes AS utf8Bytes,
      translation_sha256 AS sha256
    FROM hadith_translations
    WHERE hadith_id = ?
      AND translation_source_id = ?;
  \`);

  let losslessRoundTrips = 0;
  let gradeRecords = 0;

  for (const snapshot of plan.snapshots) {
    for (const record of snapshot.records) {
      const arabic = readArabic.get(record.id);

      assert.ok(arabic);

      assert.equal(
        decompressHadithText(arabic),
        record.arabicWithSanad,
        \`Persisted Arabic mismatch: \${record.id}\`,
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

      losslessRoundTrips++;

      for (const translation of record.translations) {
        const saved = readTranslation.get(
          record.id,
          translation.translationSourceId,
        );

        assert.ok(saved);

        assert.equal(
          decompressHadithText(saved),
          translation.translationText,
          \`Persisted translation mismatch: \${record.id}\`,
        );

        losslessRoundTrips++;
      }
    }
  }

  assert.equal(
    losslessRoundTrips,
    plan.totals.hadiths + plan.totals.translations,
  );

  const approvedEditions = db`,

      "Persisted lossless verification",
    ],

    [
      `    ...actual,

    schemaVersion: version,`,

      `    ...actual,

    losslessRoundTrips,
    gradeRecords,

    schemaVersion: version,`,

      "Compression verification statistics",
    ],

    // Import changes applied last.

    [
      `  HADITH_COMPRESSION_CONFIG,
  compressHadithText,
} from "./hadith-compression.mjs";`,

      `  HADITH_COMPRESSION_CONFIG,
  compressHadithText,
  decompressHadithText,
} from "./hadith-compression.mjs";`,

      "Existing decompression function import",
    ],
  ]);

  // ===================================================
  // PATCH 4: DATABASE OUTPUT PATH
  // ===================================================

  preparePatch("scripts/build-hadith-content.mjs", [
    [
      `const DEVELOPMENT_DATABASE_PATH = "assets/database/hadith-content.dev.r2.db";`,

      `const DEVELOPMENT_DATABASE_PATH = "assets/database/hadith-content.dev.r3.db";`,

      "New database output path",
    ],
  ]);

  changes.push({
    relativePath: REGISTRY_FILE,

    filename: path.resolve(PROJECT_ROOT, REGISTRY_FILE),

    original: registryBuffer,

    updated: JSON.stringify(registry, null, 2) + "\n",
  });

  console.log("ALL EXISTING CODE ANCHORS: PASS");

  // ===================================================
  // BACKUP EXISTING PROJECT FILES
  // ===================================================

  const backupDirectory = path.join(
    collectionDirectory,
    "backups",
    `app-before-r3-${Date.now()}`,
  );

  fs.mkdirSync(backupDirectory);

  for (const change of changes) {
    assert(
      fs.readFileSync(change.filename).equals(change.original),
      `Project file changed during preparation: ${change.relativePath}`,
    );

    const backupFile = path.join(
      backupDirectory,
      path.basename(change.filename),
    );

    fs.writeFileSync(backupFile, change.original, { flag: "wx" });
  }

  console.log("BACKUP:", backupDirectory);

  console.log("PROJECT BACKUP: PASS");

  // ===================================================
  // SAVE DEVELOPMENT SNAPSHOT
  // ===================================================

  fs.mkdirSync(snapshotDirectory);

  fs.writeFileSync(path.join(snapshotDirectory, "kitabs.json"), kitabsBuffer, {
    flag: "wx",
  });

  fs.writeFileSync(
    path.join(snapshotDirectory, "hadiths.json"),
    hadithsBuffer,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(snapshotDirectory, "source-validation-report.json"),
    originalReportBuffer,
    { flag: "wx" },
  );

  fs.writeFileSync(
    path.join(snapshotDirectory, "verification-report.json"),
    JSON.stringify(verificationReport, null, 2),
    { flag: "wx" },
  );

  assert.equal(
    sha256(fs.readFileSync(path.join(snapshotDirectory, "hadiths.json"))),
    hadithsHash,
  );

  assert.equal(
    sha256(fs.readFileSync(path.join(snapshotDirectory, "kitabs.json"))),
    kitabsHash,
  );

  console.log("SNAPSHOT:", snapshotDirectory);

  console.log("DEVELOPMENT SNAPSHOT: PASS");

  // ===================================================
  // APPLY VERIFIED PROJECT CHANGES
  // ===================================================

  for (const change of changes) {
    fs.writeFileSync(change.filename, change.updated, "utf8");

    assert.equal(fs.readFileSync(change.filename, "utf8"), change.updated);

    console.log("[UPDATED]", change.relativePath);
  }

  // ===================================================
  // SUMMARY
  // ===================================================

  console.log("\n===== REVISION 3 PREPARATION =====");

  console.log("SCHEMA VERSION: 2");

  console.log("CONTENT REVISION: 3");

  console.log("COMPRESSION: DEFLATE-RAW LEVEL 9");

  console.log("COLLECTIONS: 3");

  console.log("EXPECTED TOTAL KITABS: 208");

  console.log("EXPECTED TOTAL HADITHS: 20400");

  console.log("ABU DAWOOD GRADES:", imamAbuDawood);

  console.log("ALBANI GRADES:", sheikhAlbani);

  console.log("UNGRADED:", ungraded);

  console.log("EXISTING R2 DATABASE MODIFIED: NO");

  console.log("QURAN DATABASE MODIFIED: NO");

  console.log("APP CONNECTION MODIFIED: NO");

  console.log("PUBLIC RELEASE APPROVED: NO");

  console.log("\nREVISION 3 PREPARATION: PASS");
}

try {
  main();
} catch (error) {
  console.error("PREPARATION FAILED:", error.message);
  process.exitCode = 1;
}
