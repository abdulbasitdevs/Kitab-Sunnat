import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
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

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function readJson(buffer) {
  return JSON.parse(
    new TextDecoder("utf-8", {
      fatal: true,
    }).decode(buffer),
  );
}

// --------------------------------------------------
// ORIGINAL SOURCE VALIDATION
// --------------------------------------------------

function validateOriginalSource(source) {
  assert(
    isObject(source) &&
      isText(source.id) &&
      isText(source.format) &&
      isText(source.datasetPath) &&
      isText(source.metadataPath),
    "Invalid Hadith source configuration.",
  );

  const buffer = readFileSync(source.datasetPath);
  const actualHash = getHash(buffer);

  assert(
    actualHash === source.sourceSha256,
    `Hadith source fingerprint mismatch: ${source.id}`,
  );

  const metadata = readJson(readFileSync(source.metadataPath));

  assert(
    metadata.sourceId === source.id &&
      metadata.sourceBookId === source.sourceBookId,
    `Hadith source metadata mismatch: ${source.id}`,
  );

  assert(
    metadata.originalDataset?.sha256 === actualHash,
    `Hadith metadata fingerprint mismatch: ${source.id}`,
  );

  assert(
    metadata.originalDataset?.sizeBytes === buffer.length,
    `Hadith dataset file size mismatch: ${source.id}`,
  );

  assert(
    metadata.structureAudit?.totalHadithRecords === source.expectedHadithCount,
    `Hadith expected record count mismatch: ${source.id}`,
  );

  assert(
    source.developmentOnly === true &&
      source.verification?.redistributionApproved === false &&
      metadata.distribution?.developmentOnly === true &&
      metadata.distribution?.redistributionApproved === false &&
      metadata.distribution?.publicReleaseAllowed === false,
    `Review Hadith release restrictions: ${source.id}`,
  );

  const dataset = readJson(buffer);

  assert(isObject(dataset), `Invalid Hadith dataset: ${source.id}`);

  return {
    dataset,
    metadata,
    actualHash,
  };
}
// --------------------------------------------------
// KETABONLINE HADITH ADAPTER
// --------------------------------------------------

function readKetabOnlineHadith(dataset, source, metadata) {
  assert(
    Array.isArray(dataset.pages) &&
      Array.isArray(dataset.pagination) &&
      Array.isArray(dataset.index),
    "Invalid KetabOnline Hadith structure.",
  );

  assert(
    dataset.pages.length === source.expectedHadithCount,
    "KetabOnline Hadith record count mismatch.",
  );

  assert(
    dataset.pagination.length === source.expectedHadithCount,
    "KetabOnline pagination count mismatch.",
  );

  assert(
    dataset.index.length === metadata.structureAudit.indexEntries,
    "KetabOnline index count mismatch.",
  );

  const records = [];
  const contentIssues = [];
  const pageIds = new Set();

  const statistics = {
    totalHadiths: 0,
    arabicRecords: 0,
    urduTranslationRecords: 0,
    missingTranslations: 0,
    emptyFormattingParagraphs: 0,
    mixedParagraphCorrections: 0,
    privateUseCharacters: 0,
    replacementCharacters: 0,
  };

  for (let index = 0; index < dataset.pages.length; index++) {
    const page = dataset.pages[index];
    const expectedNumber = index + 1;

    assert(
      isObject(page) &&
        Number(page.id) === expectedNumber &&
        Number(page.page) === expectedNumber,
      `Unexpected Hadith page: ${expectedNumber}`,
    );

    assert(!pageIds.has(String(page.id)), `Duplicate Hadith page: ${page.id}`);

    pageIds.add(String(page.id));

    const pagination = dataset.pagination[index];

    assert(
      Number(pagination?.number) === expectedNumber &&
        Number(pagination?.page_id) === Number(page.id),
      `Pagination mismatch: ${expectedNumber}`,
    );

    const paragraphs = extractParagraphs(page.content);

    assert(
      paragraphs.length >= 3,
      `Incomplete Hadith structure: ${expectedNumber}`,
    );

    const kitab = paragraphs[0];
    const bab = paragraphs[1];
    const arabic = paragraphs[2];

    assert(
      isText(kitab.text) && isText(bab.text) && isText(arabic.text),
      `Missing required Hadith content: ${expectedNumber}`,
    );

    assert(
      extractHadithNumber(arabic.text) === expectedNumber,
      `Arabic Hadith number mismatch: ${expectedNumber}`,
    );

    let arabicHtml = arabic.html;
    let urduHtml = null;

    // Preserve all nonempty content after Arabic.

    const remaining = paragraphs.slice(3);

    const nonempty = remaining.filter((paragraph) => isText(paragraph.text));

    statistics.emptyFormattingParagraphs += remaining.length - nonempty.length;

    // Handle the verified mixed Arabic/Urdu record.

    if (source.sourceBookId === 1003005 && expectedNumber === 6576) {
      const separated = splitBukhari6576(arabic);

      arabicHtml = separated.arabicHtml;
      urduHtml = separated.urduHtml;

      statistics.mixedParagraphCorrections++;
    } else {
      if (nonempty.length > 0) {
        urduHtml = nonempty[0].html;
      }
    }

    // Report missing content without guessing.

    if (urduHtml === null) {
      statistics.missingTranslations++;

      contentIssues.push({
        hadithNumber: expectedNumber,
        type: "missing-translation",
      });
    } else {
      statistics.urduTranslationRecords++;
    }

    // Audit only content included in the Hadith module.

    const includedText = [
      kitab.text,
      bab.text,
      stripHtml(arabicHtml),
      urduHtml === null ? "" : stripHtml(urduHtml),
    ].join("\n");

    const issues = detectContentIssues(includedText);

    for (const issue of issues) {
      contentIssues.push({
        hadithNumber: expectedNumber,
        ...issue,
      });

      if (issue.type === "private-use-character") {
        statistics.privateUseCharacters += issue.occurrences;
      }

      if (issue.type === "replacement-character") {
        statistics.replacementCharacters += issue.occurrences;
      }
    }

    records.push({
      hadithNumber: expectedNumber,
      sourcePageId: String(page.id),
      kitabTitle: kitab.text,
      babTitle: bab.text,
      arabicHtml,
      urduHtml,
    });

    statistics.totalHadiths++;
    statistics.arabicRecords++;
  }

  return {
    records,
    originalIndex: dataset.index,
    contentIssues,
    statistics,
  };
}

// --------------------------------------------------
// PERMANENT URDU CORRECTION LOADER
// --------------------------------------------------

function loadUrduCorrectionCandidates(source, metadata, records) {
  const entries = metadata.corrections ?? [];

  assert(Array.isArray(entries), "Invalid Hadith corrections metadata.");

  const candidates = new Map();

  const recordsByNumber = new Map(
    records.map((record) => [record.hadithNumber, record]),
  );

  for (const entry of entries) {
    const number = entry.hadithNumber;

    assert(
      Number.isInteger(number) && recordsByNumber.has(number),
      `Unknown correction Hadith: ${number}`,
    );

    assert(!candidates.has(number), `Duplicate Hadith correction: ${number}`);

    assert(
      entry.file === `corrections/bukhari-${number}.json`,
      `Invalid correction file path: ${number}`,
    );

    const filePath = join(dirname(source.metadataPath), entry.file);

    const buffer = readFileSync(filePath);

    assert(
      getHash(buffer) === entry.sha256,
      `Correction fingerprint mismatch: ${number}`,
    );

    const correction = readJson(buffer);

    assert(
      correction.bookId === source.sourceBookId &&
        correction.hadithNumber === number,
      `Correction Hadith mapping mismatch: ${number}`,
    );

    assert(
      correction.verificationStatus === entry.status,
      `Correction status mismatch: ${number}`,
    );

    assert(
      isText(correction.urduTranslation) &&
        !/[\uE002\uFFFD]/u.test(correction.urduTranslation),
      `Invalid Urdu correction: ${number}`,
    );

    assert(
      isText(correction.translator) &&
        isText(correction.sourceUrl) &&
        /^[a-f0-9]{64}$/u.test(correction.sourceSha256),
      `Incomplete correction provenance: ${number}`,
    );

    candidates.set(number, {
      hadithNumber: number,
      urduTranslation: correction.urduTranslation,
      translator: correction.translator,
      sourceUrl: correction.sourceUrl,
      sourceSha256: correction.sourceSha256,
      correctionSha256: entry.sha256,
      verificationStatus: entry.status,
    });
  }

  return [...candidates.values()];
}

// --------------------------------------------------
// ISLAMIC URDU BOOKS HADITH JSON ADAPTER
// --------------------------------------------------

export function readIslamicUrduBooksHadith(dataset, source) {
  assert(
    isObject(dataset) &&
      dataset.collection === source.id &&
      Array.isArray(dataset.records),
    "Invalid Islamic Urdu Books dataset.",
  );

  assert(
    dataset.developmentOnly === true && source.developmentOnly === true,
    "Islamic Urdu Books release restrictions must be preserved.",
  );

  assert(
    dataset.translator === "مولانا محمد داود راز",
    "Invalid Islamic Urdu Books translator.",
  );

  assert(
    dataset.records.length === source.expectedHadithCount,
    "Islamic Urdu Books Hadith count mismatch.",
  );

  const expectedNumbers =
    source.sampleOnly === true
      ? source.expectedHadithNumbers
      : Array.from({ length: 7563 }, (_, index) => index + 1);

  assert(
    Array.isArray(expectedNumbers) &&
      expectedNumbers.length === source.expectedHadithCount &&
      new Set(expectedNumbers).size === expectedNumbers.length &&
      expectedNumbers.every(
        (number) => Number.isInteger(number) && number >= 1 && number <= 7563,
      ),
    "Invalid expected Sahih Bukhari numbers.",
  );

  const records = [];
  const contentIssues = [];

  const statistics = {
    totalHadiths: 0,
    arabicRecords: 0,
    urduTranslationRecords: 0,
    gradingRecords: 0,
    missingGradingAttributions: 0,
    alignmentReviewRecords: 0,
  };

  const alignmentReview = dataset.alignmentReviewRequired;

  assert(
    Array.isArray(alignmentReview) &&
      new Set(alignmentReview).size === alignmentReview.length &&
      alignmentReview.every((number) => expectedNumbers.includes(number)),
    "Invalid Hadith alignment review list.",
  );

  const alignmentNumbers = new Set(alignmentReview);

  for (let index = 0; index < dataset.records.length; index++) {
    const record = dataset.records[index];
    const expectedNumber = expectedNumbers[index];

    assert(
      isObject(record) && record.hadithNumber === expectedNumber,
      `Unexpected Islamic Urdu Books Hadith: ${expectedNumber}`,
    );

    const requiredContent = [
      record.babArabic,
      record.babUrdu,
      record.arabicHadithWithSanad,
      record.urduHadithWithSanad,
      record.gradingOriginal,
      record.reference,
    ];

    assert(
      requiredContent.every((value) => isText(value) && !/\uFFFD/u.test(value)),
      `Missing or corrupted Hadith content: ${expectedNumber}`,
    );

    assert(
      new RegExp(`حدیث:\\s*${expectedNumber}\\s*\\]$`).test(record.reference),
      `Hadith reference mismatch: ${expectedNumber}`,
    );

    assert(
      record.gradingScholar === null,
      `Unverified grading attribution: ${expectedNumber}`,
    );

    if (alignmentNumbers.has(expectedNumber)) {
      contentIssues.push({
        hadithNumber: expectedNumber,
        type: "arabic-urdu-alignment-review-required",
      });

      statistics.alignmentReviewRecords++;
    }

    const issues = detectContentIssues(requiredContent.join("\n"));

    for (const issue of issues) {
      contentIssues.push({
        hadithNumber: expectedNumber,
        ...issue,
      });
    }

    records.push({
      hadithNumber: expectedNumber,
      babArabic: record.babArabic,
      babUrdu: record.babUrdu,
      arabicHadithWithSanad: record.arabicHadithWithSanad,
      urduHadithWithSanad: record.urduHadithWithSanad,
      gradingOriginal: record.gradingOriginal,
      gradingScholar: record.gradingScholar,
      reference: record.reference,
    });

    statistics.totalHadiths++;
    statistics.arabicRecords++;
    statistics.urduTranslationRecords++;
    statistics.gradingRecords++;
    statistics.missingGradingAttributions++;
  }

  return {
    records,
    contentIssues,
    statistics,
  };
}
// --------------------------------------------------
// PERMANENT HADITH ADAPTER REGISTRY
// --------------------------------------------------

const HADITH_ADAPTERS = new Map([
  ["ketabonline-hadith-json", readKetabOnlineHadith],
  ["islamicurdubooks-hadith-json", readIslamicUrduBooksHadith],
]);
// --------------------------------------------------
// KETABONLINE CONTENT EXTRACTION HELPERS
// --------------------------------------------------

function extractParagraphs(html) {
  assert(isText(html), "Empty KetabOnline Hadith content.");

  const pattern = /<p\b[^>]*>([\s\S]*?)<\/p>/giu;

  return [...html.matchAll(pattern)].map((match, index) => ({
    position: index + 1,
    html: match[1],
    text: stripHtml(match[1]),
  }));
}

function stripHtml(html) {
  return html.replace(/<[^>]*>/gu, "").trim();
}

function extractHadithNumber(text) {
  const match = text.match(/^(\d+)\s+/u);

  assert(match !== null, "Missing Arabic Hadith number.");

  return Number(match[1]);
}

function detectContentIssues(text) {
  const issues = [];

  const privateUseCharacters = [...text.matchAll(/\uE002/gu)].length;

  const replacementCharacters = [...text.matchAll(/\uFFFD/gu)].length;

  if (privateUseCharacters > 0) {
    issues.push({
      type: "private-use-character",
      codePoint: "U+E002",
      occurrences: privateUseCharacters,
    });
  }

  if (replacementCharacters > 0) {
    issues.push({
      type: "replacement-character",
      codePoint: "U+FFFD",
      occurrences: replacementCharacters,
    });
  }

  return issues;
}

// --------------------------------------------------
// VERIFIED BUKHARI STRUCTURAL EXCEPTIONS
// --------------------------------------------------

function splitBukhari6576(paragraph) {
  const pattern =
    /<span\b[^>]*class="g-parentheses"[^>]*>\s*\(\s*دوسری سند\s*\)\s*<\/span>/u;

  const match = pattern.exec(paragraph.html);

  assert(match !== null, "Hadith 6576 translation boundary not found.");

  const arabicHtml = paragraph.html.slice(0, match.index);

  const urduHtml = paragraph.html.slice(match.index);

  assert(
    arabicHtml + urduHtml === paragraph.html,
    "Hadith 6576 original content mismatch.",
  );

  assert(
    isText(stripHtml(arabicHtml)) && isText(stripHtml(urduHtml)),
    "Invalid Hadith 6576 content separation.",
  );

  return {
    arabicHtml,
    urduHtml,
  };
}
// --------------------------------------------------
// LOAD AND VALIDATE A HADITH SOURCE
// --------------------------------------------------

export function loadHadithSource(source) {
  console.log(`Loading Hadith source: ${source.id}`);

  const { dataset, metadata, actualHash } = validateOriginalSource(source);

  const adapter = HADITH_ADAPTERS.get(source.format);

  assert(
    typeof adapter === "function",
    `Unsupported Hadith format: ${source.format}`,
  );

  const result = adapter(dataset, source, metadata);

  assert(
    result.statistics.totalHadiths === source.expectedHadithCount,
    `Unexpected Hadith count: ${source.id}`,
  );

  assert(
    getHash(readFileSync(source.datasetPath)) === actualHash,
    `Original Hadith dataset changed: ${source.id}`,
  );

  let correctionCandidates = [];

  if (source.format === "ketabonline-hadith-json") {
    correctionCandidates = loadUrduCorrectionCandidates(
      source,
      metadata,
      result.records,
    );
  } else {
    assert(
      metadata.corrections === undefined ||
        (Array.isArray(metadata.corrections) &&
          metadata.corrections.length === 0),
      `Unsupported corrections metadata: ${source.id}`,
    );
  }

  return {
    id: source.id,
    metadata,
    actualHash,
    ...result,
    correctionCandidates,
  };
}
