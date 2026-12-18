import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

// --------------------------------------------------
// PERMANENT SNAPSHOT ADAPTER CONFIGURATION
// --------------------------------------------------

const SUPPORTED_FORMAT = "normalized-hadith-snapshot-json";

const SUPPORTED_NUMBERING_PROFILE = "continuous-integer";

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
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

function isPositiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isHash(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
}

function isIdentifier(value) {
  return typeof value === "string" && /^[a-z0-9_]+$/u.test(value);
}

function getHash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function readJson(buffer) {
  const text = new TextDecoder("utf-8", {
    fatal: true,
  }).decode(buffer);

  return JSON.parse(text);
}

// --------------------------------------------------
// SAFE DATASET PATH RESOLUTION
// --------------------------------------------------

function resolveInside(root, ...parts) {
  const base = resolve(root);
  const target = resolve(base, ...parts);
  const difference = relative(base, target);

  assert(
    difference !== ".." &&
      !difference.startsWith(`..${sep}`) &&
      !isAbsolute(difference),
    "Hadith dataset path is outside the configured root.",
  );

  return target;
}

// --------------------------------------------------
// ORIGINAL SOURCE IDENTIFIERS
// --------------------------------------------------

function normalizeSourceKey(value, context) {
  if (typeof value === "number") {
    assert(isPositiveInteger(value), `Invalid numeric source key: ${context}`);

    return String(value);
  }

  assert(
    isText(value) && value === value.trim(),
    `Invalid source key: ${context}`,
  );

  return value;
}

function normalizeNumberLabel(value, context) {
  if (typeof value === "number") {
    assert(
      Number.isSafeInteger(value) && value >= 0,
      `Invalid numeric label: ${context}`,
    );

    return String(value);
  }

  assert(
    isText(value) && value === value.trim(),
    `Invalid number label: ${context}`,
  );

  return value;
}

function createKitabId(editionId, sourceKey) {
  return `${editionId}:kitab:${encodeURIComponent(sourceKey)}`;
}

function createHadithId(editionId, sourceKey) {
  return `${editionId}:hadith:${encodeURIComponent(sourceKey)}`;
}

// --------------------------------------------------
// VALIDATE SOURCE CONFIGURATION
// --------------------------------------------------

function validateSourceConfiguration(source) {
  assert(
    isObject(source) && isIdentifier(source.id),
    "Invalid Hadith source configuration.",
  );

  assert(source.enabled === true, `Hadith source is disabled: ${source.id}`);

  assert(
    source.format === SUPPORTED_FORMAT,
    `Unsupported Hadith snapshot format: ${source.format}`,
  );

  assert(
    source.developmentOnly === true &&
      source.verification?.structurallyComplete === true &&
      source.verification?.approvedForPublicRelease === false,
    `Invalid source release configuration: ${source.id}`,
  );

  assert(
    isPositiveInteger(source.displayOrder) &&
      isPositiveInteger(source.expectedKitabCount) &&
      isPositiveInteger(source.expectedHadithCount),
    `Invalid source statistics: ${source.id}`,
  );

  for (const language of ["arabic", "urdu", "english"]) {
    assert(
      isText(source.name?.[language]),
      `Missing collection name: ${source.id}/${language}`,
    );
  }

  const edition = source.edition;

  assert(
    isObject(edition) &&
      isIdentifier(edition.id) &&
      isText(edition.name) &&
      isText(edition.sourceProvider) &&
      isText(edition.sourceUrl) &&
      isPositiveInteger(edition.displayOrder),
    `Invalid edition configuration: ${source.id}`,
  );

  const snapshot = source.snapshot;

  assert(
    isObject(snapshot) &&
      isText(snapshot.id) &&
      isText(snapshot.directory) &&
      isHash(snapshot.datasetHash) &&
      isPositiveInteger(snapshot.reportSchemaVersion) &&
      isText(snapshot.verificationReport),
    `Invalid snapshot configuration: ${source.id}`,
  );

  const numbering = source.numbering;

  assert(
    isObject(numbering) &&
      isIdentifier(numbering.primarySystem) &&
      numbering.profile === SUPPORTED_NUMBERING_PROFILE,
    `Unsupported numbering profile: ${source.id}`,
  );

  assert(
    isPositiveInteger(numbering.firstHadithNumber) &&
      isPositiveInteger(numbering.lastHadithNumber) &&
      numbering.lastHadithNumber >= numbering.firstHadithNumber &&
      numbering.lastHadithNumber - numbering.firstHadithNumber + 1 ===
        source.expectedHadithCount,
    `Invalid Hadith number range: ${source.id}`,
  );

  const alternatives = numbering.alternativeFields ?? [];

  assert(
    Array.isArray(alternatives),
    `Invalid alternative numbering configuration: ${source.id}`,
  );

  const alternativeSystems = new Set();

  for (const alternative of alternatives) {
    assert(
      isObject(alternative) &&
        isIdentifier(alternative.system) &&
        isText(alternative.recordField) &&
        alternative.system !== numbering.primarySystem &&
        !alternativeSystems.has(alternative.system),
      `Invalid alternative numbering field: ${source.id}`,
    );

    alternativeSystems.add(alternative.system);
  }
  // Support one selected translation per Hadith,
  // with multiple registered translators.

  assert(
    Array.isArray(source.translations) && source.translations.length > 0,
    `Missing snapshot translation sources: ${source.id}`,
  );

  const selectorField = source.translationSelectorField;

  if (source.translations.length > 1) {
    assert(
      isText(selectorField),
      `Missing translation selector field: ${source.id}`,
    );
  }

  const translationIds = new Set();
  const sourceTranslatorIds = new Set();

  let defaultCount = 0;

  for (const translation of source.translations) {
    assert(
      isIdentifier(translation.id) &&
        isIdentifier(translation.sourceTranslatorId) &&
        isText(translation.languageCode) &&
        isText(translation.translatorName) &&
        isText(translation.sourceProvider) &&
        isText(translation.sourceUrl) &&
        isText(translation.recordField) &&
        isPositiveInteger(translation.displayOrder) &&
        typeof translation.default === "boolean" &&
        translation.verification?.approvedForPublicRelease === false,
      `Invalid translation configuration: ${source.id}`,
    );

    assert(
      !translationIds.has(translation.id) &&
        !sourceTranslatorIds.has(translation.sourceTranslatorId),
      `Duplicate translation source: ${source.id}`,
    );

    translationIds.add(translation.id);
    sourceTranslatorIds.add(translation.sourceTranslatorId);

    if (translation.default) {
      defaultCount++;
    }
  }

  assert(defaultCount === 1, `Expected one primary translator: ${source.id}`);
}

// --------------------------------------------------
// READ AND VERIFY ORIGINAL JSON FILES
// --------------------------------------------------

function readVerifiedSnapshotFile(snapshotDirectory, file, label) {
  assert(
    isObject(file) &&
      isText(file.name) &&
      isPositiveInteger(file.bytes) &&
      isHash(file.sha256),
    `Invalid snapshot file configuration: ${label}`,
  );

  const filePath = resolveInside(snapshotDirectory, file.name);

  const buffer = readFileSync(filePath);

  assert(buffer.length === file.bytes, `Snapshot file size mismatch: ${label}`);

  const actualHash = getHash(buffer);

  assert(actualHash === file.sha256, `Snapshot SHA256 mismatch: ${label}`);

  return {
    data: readJson(buffer),
    sha256: actualHash,
    bytes: buffer.length,
  };
}

// --------------------------------------------------
// VERIFY SNAPSHOT REPORT
// --------------------------------------------------

function validateSnapshotReport(report, source) {
  assert(isObject(report), `Invalid snapshot report: ${source.id}`);

  // Sahih Muslim mixed-translator snapshot.
  // Preserve the existing Bukhari verification below.

  if (source.id === "sahih_muslim") {
    assert(
      report.schemaVersion === source.snapshot.reportSchemaVersion &&
        report.collectionId === source.id &&
        report.snapshotId === source.snapshot.id &&
        report.datasetSha256 === source.snapshot.datasetHash,
      "Muslim snapshot identity mismatch.",
    );

    assert(
      report.totalKitabs === source.expectedKitabCount &&
        report.totalHadiths === source.expectedHadithCount &&
        report.missingHadiths === 0,
      "Muslim snapshot count mismatch.",
    );

    assert(
      report.alviTranslations === 7457 &&
        report.jalalpuriTranslations === 106 &&
        report.primaryTranslatorId === "urdu_abdul_aziz_alvi",
      "Muslim translator count mismatch.",
    );

    assert(
      Array.isArray(report.translationSources) &&
        report.translationSources.length === 2,
      "Muslim translation sources missing.",
    );

    for (const translation of source.translations) {
      const expected = report.translationSources.find(
        (item) => item.translatorId === translation.sourceTranslatorId,
      );

      assert(
        expected && expected.hadithCount === translation.expectedHadithCount,
        "Muslim translation attribution mismatch.",
      );
    }

    assert(
      Array.isArray(report.fallbackHadithNumbers) &&
        report.fallbackHadithNumbers.length === 106 &&
        new Set(report.fallbackHadithNumbers).size === 106,
      "Muslim fallback numbers mismatch.",
    );

    assert(
      report.structurallyComplete === true &&
        report.developmentOnly === true &&
        report.losslessCompressionVerified === true &&
        report.urduSanadPreserved === true &&
        report.originalArabicPreserved === true &&
        report.originalNumberingPreserved === true &&
        report.independentContentAuditComplete === false &&
        report.redistributionApproved === false &&
        report.approvedForPublicRelease === false,
      "Muslim verification status mismatch.",
    );

    assert(
      report.compressionRoundTrips === 15126 &&
        report.kitabsSha256 === source.snapshot.files.kitabs.sha256 &&
        report.hadithsSha256 === source.snapshot.files.hadiths.sha256,
      "Muslim snapshot fingerprint mismatch.",
    );

    return;
  }

  assert(
    report.schemaVersion === source.snapshot.reportSchemaVersion &&
      report.collectionId === source.id &&
      report.snapshotId === source.snapshot.id &&
      report.datasetHash === source.snapshot.datasetHash,
    `Snapshot report identity mismatch: ${source.id}`,
  );

  assert(
    report.translatorId === source.translations[0].sourceTranslatorId,
    `Snapshot translator mismatch: ${source.id}`,
  );

  assert(
    report.structurallyComplete === true &&
      report.developmentOnly === true &&
      report.redistributionApproved === false &&
      report.independentContentAuditComplete === false,
    `Unexpected snapshot verification status: ${source.id}`,
  );

  assert(
    report.expectedKitabCount === source.expectedKitabCount &&
      report.actualKitabCount === source.expectedKitabCount &&
      report.expectedHadithCount === source.expectedHadithCount &&
      report.validHadithCount === source.expectedHadithCount &&
      report.missingHadithCount === 0 &&
      report.invalidHadithCount === 0,
    `Snapshot completeness mismatch: ${source.id}`,
  );

  assert(
    Array.isArray(report.missingHadithNumbers) &&
      report.missingHadithNumbers.length === 0 &&
      Array.isArray(report.invalidHadithRecords) &&
      report.invalidHadithRecords.length === 0,
    `Unresolved structural snapshot records: ${source.id}`,
  );

  for (const file of Object.values(source.snapshot.files)) {
    const reported = report.files?.[file.name];

    assert(
      reported?.sha256 === file.sha256 && reported?.bytes === file.bytes,
      `Snapshot report fingerprint mismatch: ${file.name}`,
    );
  }
}

// --------------------------------------------------
// NORMALIZE AND VALIDATE CANONICAL KITABAIN
// --------------------------------------------------

function normalizeKitabs(rawKitabs, source) {
  assert(
    Array.isArray(rawKitabs) && rawKitabs.length === source.expectedKitabCount,
    `Unexpected Kitab count: ${source.id}`,
  );

  const kitabs = [];
  const kitabBySourceKey = new Map();

  let nextExpectedHadith = source.numbering.firstHadithNumber;

  for (let index = 0; index < rawKitabs.length; index++) {
    const raw = rawKitabs[index];

    assert(isObject(raw), `Invalid Kitab record: ${index + 1}`);

    const sourceKey = normalizeSourceKey(
      raw.kitabId,
      `${source.id}/kitab/${index + 1}`,
    );

    assert(
      !kitabBySourceKey.has(sourceKey),
      `Duplicate source Kitab ID: ${sourceKey}`,
    );

    assert(
      isText(raw.kitabArabic) && isText(raw.kitabUrdu),
      `Invalid Kitab titles: ${sourceKey}`,
    );

    assert(
      isPositiveInteger(raw.startHadithNumber) &&
        isPositiveInteger(raw.endHadithNumber) &&
        raw.startHadithNumber === nextExpectedHadith &&
        raw.endHadithNumber >= raw.startHadithNumber &&
        raw.endHadithNumber <= source.numbering.lastHadithNumber,
      `Invalid Kitab range: ${sourceKey}`,
    );

    const kitab = {
      id: createKitabId(source.edition.id, sourceKey),

      editionId: source.edition.id,

      sourceKitabKey: sourceKey,

      kitabNumber: normalizeNumberLabel(raw.kitabNumber, sourceKey),

      kitabArabic: raw.kitabArabic,
      kitabUrdu: raw.kitabUrdu,

      displayOrder: index + 1,

      startHadithNumber: String(raw.startHadithNumber),
      endHadithNumber: String(raw.endHadithNumber),
    };

    kitabs.push(kitab);

    kitabBySourceKey.set(sourceKey, {
      kitab,
      first: raw.startHadithNumber,
      last: raw.endHadithNumber,
    });

    nextExpectedHadith = raw.endHadithNumber + 1;
  }

  assert(
    nextExpectedHadith === source.numbering.lastHadithNumber + 1,
    `Incomplete Kitab range coverage: ${source.id}`,
  );

  return {
    kitabs,
    kitabBySourceKey,
  };
}

// --------------------------------------------------
// ALTERNATIVE HADITH NUMBERINGS
// --------------------------------------------------

function normalizeAlternativeNumberings(raw, source, hadithId) {
  const result = [];

  const fields = source.numbering.alternativeFields ?? [];

  for (const field of fields) {
    const value = raw[field.recordField];

    if (value === null || value === undefined) {
      continue;
    }

    result.push({
      hadithId,
      numberingSystem: field.system,

      numberLabel: normalizeNumberLabel(value, `${hadithId}/${field.system}`),
    });
  }

  return result;
}

// --------------------------------------------------
// NORMALIZE AND VALIDATE HADITH RECORDS
// --------------------------------------------------

function normalizeHadiths(rawHadiths, source, kitabBySourceKey) {
  assert(
    Array.isArray(rawHadiths) &&
      rawHadiths.length === source.expectedHadithCount,
    `Unexpected Hadith count: ${source.id}`,
  );

  const records = [];

  const translationSources = new Map(
    source.translations.map((translation) => [
      translation.sourceTranslatorId,
      translation,
    ]),
  );

  const translationCounts = new Map();

  const selectorField = source.translationSelectorField;

  const usedKitabs = new Set();

  let alternativeNumberingCount = 0;

  for (let index = 0; index < rawHadiths.length; index++) {
    const raw = rawHadiths[index];

    const expectedNumber = source.numbering.firstHadithNumber + index;

    assert(
      isObject(raw) && raw.hadithNumber === expectedNumber,
      `Missing, duplicate or incorrectly ordered Hadith: ${expectedNumber}`,
    );

    const sourceKitabKey = normalizeSourceKey(
      raw.kitabId,
      `${source.id}/hadith/${expectedNumber}`,
    );

    const mapping = kitabBySourceKey.get(sourceKitabKey);

    assert(
      mapping !== undefined,
      `Unknown Kitab for Hadith: ${expectedNumber}`,
    );

    assert(
      expectedNumber >= mapping.first && expectedNumber <= mapping.last,
      `Incorrect Kitab mapping: Hadith ${expectedNumber}`,
    );

    assert(
      isText(raw.arabicWithSanad),
      `Missing or invalid Arabic text: ${expectedNumber}`,
    );

    const translationSource = selectorField
      ? translationSources.get(raw[selectorField])
      : source.translations[0];

    assert(
      translationSource !== undefined,
      `Unknown translator: Hadith ${expectedNumber}`,
    );

    const translatorId = translationSource.sourceTranslatorId;

    translationCounts.set(
      translatorId,
      (translationCounts.get(translatorId) ?? 0) + 1,
    );

    const translationText = raw[translationSource.recordField];

    assert(
      isText(translationText),
      `Missing or invalid translation: ${expectedNumber}`,
    );

    const sourceRecordKey = String(expectedNumber);

    const hadithId = createHadithId(source.edition.id, sourceRecordKey);

    const numberings = normalizeAlternativeNumberings(raw, source, hadithId);

    let grade = null;
    let gradeBy = null;

    if (source.id === "sunan_abu_dawood" || source.id === "sunan_ibn_majah" || source.id === "sunan_nasai" || source.id === "jami_tirmidhi") {
      assert(
        Object.hasOwn(raw, "grade") &&
          Object.hasOwn(raw, "gradeBy"),
        `Missing grading fields: ${expectedNumber}`,
      );

      grade = raw.grade;
      gradeBy = raw.gradeBy;

      assert(
        (grade === null && gradeBy === null) ||
          (
            isText(grade) &&
            isText(gradeBy) &&
            [
              ...(source.id === "jami_tirmidhi" ? ["الإمام الترمذي", "الإمام البخاري", "الشيخ زبير علي زئي"] : source.id === "sunan_nasai" ? ["الإمام النسائي", "الشيخ زبير علي زئي"] : source.id === "sunan_ibn_majah" ? ["الإمام ابن ماجه", "الحافظ زبير علي زئي"] : ["الإمام أبو داود"]),
              "الشيخ محمد ناصر الدين الألباني",
            ].includes(gradeBy)
          ),
        `Invalid grading attribution: ${expectedNumber}`,
      );
    }

    records.push({
      id: hadithId,

      editionId: source.edition.id,
      kitabId: mapping.kitab.id,

      sourceRecordKey,
      hadithNumber: String(raw.hadithNumber),

      displayOrder: index + 1,

      // Preserve the exact original religious text.
      // No trimming, rewriting or normalization.

      arabicWithSanad: raw.arabicWithSanad,

      grade,
      gradeBy,

      translations: [
        {
          translationSourceId: translationSource.id,
          translationText,
        },
      ],

      numberings,
    });

    usedKitabs.add(sourceKitabKey);

    alternativeNumberingCount += numberings.length;
  }

  assert(
    usedKitabs.size === source.expectedKitabCount,
    `One or more Kitabain contain no Hadith records: ${source.id}`,
  );
  for (const translation of source.translations) {
    const actual = translationCounts.get(translation.sourceTranslatorId) ?? 0;

    const expected =
      translation.expectedHadithCount ?? source.expectedHadithCount;

    assert(
      actual === expected,
      `Translation record count mismatch: ${translation.sourceTranslatorId}`,
    );
  }
  return {
    records,
    statistics: {
      totalHadiths: records.length,
      arabicRecords: records.length,
      translationRecords: records.length,
      mappedKitabs: usedKitabs.size,
      alternativeNumberingCount,
    },
  };
}

// --------------------------------------------------
// PUBLIC SNAPSHOT ADAPTER
// --------------------------------------------------

export function loadHadithSnapshot(source, datasetRoot) {
  validateSourceConfiguration(source);

  assert(isText(datasetRoot), "Hadith dataset root is missing.");

  const snapshotDirectory = resolveInside(
    datasetRoot,
    source.snapshot.directory,
  );

  const reportBuffer = readFileSync(
    resolveInside(snapshotDirectory, source.snapshot.verificationReport),
  );

  const report = readJson(reportBuffer);

  validateSnapshotReport(report, source);

  const verifiedKitabs = readVerifiedSnapshotFile(
    snapshotDirectory,
    source.snapshot.files.kitabs,
    `${source.id}/kitabs`,
  );

  const verifiedHadiths = readVerifiedSnapshotFile(
    snapshotDirectory,
    source.snapshot.files.hadiths,
    `${source.id}/hadiths`,
  );
  if (source.id === "sahih_muslim") {
    const actualFallbackNumbers = verifiedHadiths.data
      .filter(
        (record) => record.urduTranslatorId === "urdu_sultan_mahmood_jalalpuri",
      )
      .map((record) => record.hadithNumber);

    const expectedFallbackNumbers = [...report.fallbackHadithNumbers].sort(
      (a, b) => a - b,
    );

    assert(
      JSON.stringify(actualFallbackNumbers) ===
        JSON.stringify(expectedFallbackNumbers),
      "Muslim fallback record mapping mismatch.",
    );
  }
  const { kitabs, kitabBySourceKey } = normalizeKitabs(
    verifiedKitabs.data,
    source,
  );

  const { records, statistics } = normalizeHadiths(
    verifiedHadiths.data,
    source,
    kitabBySourceKey,
  );

  return {
    collectionId: source.id,
    editionId: source.edition.id,
    source,

    kitabs,
    records,

    statistics: {
      ...statistics,
      totalKitabs: kitabs.length,
    },

    provenance: {
      snapshotId: source.snapshot.id,
      datasetHash: source.snapshot.datasetHash,

      verificationReport: report,
      verificationReportSha256: getHash(reportBuffer),

      kitabsSha256: verifiedKitabs.sha256,
      hadithsSha256: verifiedHadiths.sha256,
    },

    developmentOnly: true,

    structurallyComplete: true,
    independentContentAuditComplete: false,
    redistributionApproved: false,
  };
}
