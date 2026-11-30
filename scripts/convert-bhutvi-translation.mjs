import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ======================================================
// PROJECT PATHS
// ======================================================

const ROOT_DIR = fileURLToPath(new URL("../", import.meta.url));

const SOURCE_PATH = path.join(
  ROOT_DIR,
  "datasets/quran/translations/urdu/ur.abdussalambhutvi.txt",
);

const ARABIC_PATH = path.join(ROOT_DIR, "datasets/quran/quran-uthmani.txt");

const OUTPUT_PATH = path.join(
  ROOT_DIR,
  "datasets/quran/translations/urdu/ur.abdussalambhutvi.json",
);

const SUPPLEMENT_PATH = path.join(
  ROOT_DIR,
  "datasets/quran/translations/urdu/ur.abdussalambhutvi.supplement.json",
);

// ======================================================
// EXPECTED SOURCE FINGERPRINTS
// ======================================================

const EXPECTED_SOURCE_SHA256 =
  "0dc5b1bd4cbd9c0b157319095813695078982c34d402072a35bfa2e27ff764b3";

const EXPECTED_ARABIC_SHA256 =
  "7f30c647331a61100ebf24a80507dc0fcdd9f2df97f1312b5b2dfcb982a7f326";

const EXPECTED_SURAH_COUNT = 114;
const EXPECTED_AYAH_COUNT = 6236;

// ======================================================
// DOCUMENTED SURAH HEADING CORRECTIONS
// ======================================================

const HEADING_CORRECTIONS = new Map([
  [
    3656,
    {
      original: "۲۸۔ سورہ العنكبوت",
      sourceId: 28,
      correctedId: 29,
    },
  ],
  [
    4960,
    {
      original: "۵۵۔ سورۃ الجاثيۃ",
      sourceId: 55,
      correctedId: 45,
    },
  ],
  [
    7281,
    {
      original: "۱۰۶۔ سورۃ الفیل",
      sourceId: 106,
      correctedId: 105,
    },
  ],
  [
    7360,
    {
      original: "۱۰۔ سورۃ النصر",
      sourceId: 10,
      correctedId: 110,
    },
  ],
]);

const SOURCE_CREDITS = new Map([
  [7427, "ماخذ:"],
  [7428, "http://trueorators.com"],
  [7429, "تدوین اور ای بک کی تشکیل: اعجاز عبید"],
]);

// ======================================================
// HELPER FUNCTIONS
// ======================================================

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function readVerifiedFile(filePath, expectedHash) {
  assert(fs.existsSync(filePath), `Required file not found: ${filePath}`);

  const buffer = fs.readFileSync(filePath);
  const actualHash = sha256(buffer);

  assert(
    actualHash === expectedHash,
    `Source fingerprint mismatch: ${filePath}`,
  );

  return buffer;
}

function decodeUtf8(buffer) {
  return new TextDecoder("utf-8", {
    fatal: true,
  }).decode(buffer);
}

function normalizeNumber(value) {
  return Number(
    value
      .replace(/[۰-۹]/g, (character) => String(character.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, (character) => String(character.charCodeAt(0) - 1632)),
  );
}

function isValidText(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    !value.includes("\uFFFD")
  );
}

// ======================================================
// ORIGINAL ARABIC AYAH MAPPING
// ======================================================

function loadArabicMapping() {
  const buffer = readVerifiedFile(ARABIC_PATH, EXPECTED_ARABIC_SHA256);

  const text = decodeUtf8(buffer);
  const mapping = new Map();

  let totalAyahs = 0;

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^(\d+)\|(\d+)\|(.+)$/);

    if (!match) {
      continue;
    }

    const surahId = Number(match[1]);
    const ayahNumber = Number(match[2]);

    assert(
      surahId >= 1 && surahId <= 114,
      `Invalid Arabic Surah ID: ${surahId}`,
    );

    if (!mapping.has(surahId)) {
      mapping.set(surahId, []);
    }

    const ayahs = mapping.get(surahId);

    assert(
      ayahNumber === ayahs.length + 1,
      `Invalid Arabic Ayah sequence: ${surahId}:${ayahNumber}`,
    );

    ayahs.push(ayahNumber);
    totalAyahs++;
  }

  assert(mapping.size === EXPECTED_SURAH_COUNT, "Arabic Surah count mismatch");

  assert(totalAyahs === EXPECTED_AYAH_COUNT, "Arabic Ayah count mismatch");

  console.log("✅ Original Arabic fingerprint verified");
  console.log("✅ Original Arabic mapping verified");

  return mapping;
}

// ======================================================
// PARSE ORIGINAL BHUTVI TXT DATASET
// ======================================================

function parseOriginalTranslation() {
  const buffer = readVerifiedFile(SOURCE_PATH, EXPECTED_SOURCE_SHA256);

  const text = decodeUtf8(buffer);
  const lines = text.split(/\r?\n/);

  const groups = new Map();
  const appliedCorrections = new Set();
  const verifiedCredits = new Set();

  let currentSurah = null;

  for (let index = 0; index < lines.length; index++) {
    const lineNumber = index + 1;
    const line = lines[index].trim();

    if (!line || /^٭+$/.test(line)) {
      continue;
    }

    // Verified source credits.

    if (SOURCE_CREDITS.has(lineNumber)) {
      assert(
        line === SOURCE_CREDITS.get(lineNumber),
        `Source credit mismatch at line ${lineNumber}`,
      );

      verifiedCredits.add(lineNumber);
      continue;
    }

    // Recognize actual Surah headings.

    const heading = line.match(/^([۰-۹٠-٩0-9]+)\s*[۔،]\s*سور[ۃةہۂ]/);

    if (heading) {
      let surahId = normalizeNumber(heading[1]);

      const correction = HEADING_CORRECTIONS.get(lineNumber);

      if (correction) {
        assert(
          line === correction.original && surahId === correction.sourceId,
          `Unexpected heading at line ${lineNumber}`,
        );

        surahId = correction.correctedId;

        appliedCorrections.add(lineNumber);

        console.log(
          `✅ Heading correction: ${correction.sourceId} → ${surahId}`,
        );
      }

      assert(
        surahId === groups.size + 1,
        `Unexpected Surah sequence at line ${lineNumber}`,
      );

      assert(!groups.has(surahId), `Duplicate Surah: ${surahId}`);

      currentSurah = {
        id: surahId,
        heading: line,
        ayahs: new Map(),
      };

      groups.set(surahId, currentSurah);

      continue;
    }

    // Recognize numbered translation entries.

    const entry = line.match(/^([۰-۹٠-٩0-9]+)\.\s*(.+)$/);

    if (entry && currentSurah) {
      const ayahNumber = normalizeNumber(entry[1]);
      const translation = entry[2];

      assert(
        isValidText(translation),
        `Invalid translation at line ${lineNumber}`,
      );

      assert(
        ayahNumber === currentSurah.ayahs.size + 1,
        `Unexpected Ayah sequence: ${currentSurah.id}:${ayahNumber}`,
      );

      assert(
        !currentSurah.ayahs.has(ayahNumber),
        `Duplicate Ayah: ${currentSurah.id}:${ayahNumber}`,
      );

      currentSurah.ayahs.set(ayahNumber, translation);

      continue;
    }

    // Allow only known introductory content.

    if (
      !currentSurah &&
      (line === "ترجمہ قرآن مجید" || line === "حافظ عبد السلام بن محمد بھوتوی")
    ) {
      continue;
    }

    throw new Error(`Unexpected source content at line ${lineNumber}: ${line}`);
  }

  assert(
    groups.size === EXPECTED_SURAH_COUNT,
    "Translation Surah count mismatch",
  );

  assert(
    appliedCorrections.size === HEADING_CORRECTIONS.size,
    "Not all documented corrections were applied",
  );

  assert(
    verifiedCredits.size === SOURCE_CREDITS.size,
    "Source credits verification failed",
  );

  console.log("✅ Original TXT fingerprint verified");
  console.log("✅ All Surah headings parsed");
  console.log("✅ Source credits verified");

  return groups;
}

// ======================================================
// SUPPLEMENTARY BISМILLAH SOURCE
// ======================================================

function loadBismillahSupplement() {
  assert(
    fs.existsSync(SUPPLEMENT_PATH),
    "Bismillah supplement file is required",
  );

  const supplement = JSON.parse(decodeUtf8(fs.readFileSync(SUPPLEMENT_PATH)));

  assert(supplement.ayahKey === "1:1", "Invalid supplementary Ayah key");

  assert(isValidText(supplement.text), "Invalid supplementary translation");

  assert(
    supplement.translatorId === "urdu_abdussalam_bhutvi",
    "Supplementary translator mismatch",
  );

  assert(
    typeof supplement.sourceUrl === "string" &&
      supplement.sourceUrl.startsWith("https://"),
    "Supplementary source URL is required",
  );

  assert(
    supplement.sourceTextVerified === true,
    "Supplementary source text is not verified",
  );

  assert(
    supplement.approvedForPublicRelease === false,
    "Unapproved supplement must remain development-only",
  );

  console.log("✅ Supplementary source record accepted");

  if (supplement.originalEditionVerified !== true) {
    console.warn("⚠ Supplementary edition verification pending");
  }

  return supplement;
}

// ======================================================
// CONVERT TO TANZIL-COMPATIBLE JSON
// ======================================================

function convertTranslation(groups, arabicMapping, supplement) {
  const output = {};
  let totalAyahs = 0;

  for (let surahId = 1; surahId <= EXPECTED_SURAH_COUNT; surahId++) {
    const group = groups.get(surahId);
    const expectedAyahs = arabicMapping.get(surahId);

    assert(group && expectedAyahs, `Missing Surah: ${surahId}`);

    assert(
      group.ayahs.size === expectedAyahs.length,
      `Ayah count mismatch in Surah ${surahId}`,
    );

    for (const ayahNumber of expectedAyahs) {
      let translation;

      // Al-Fatiha uses different verse divisions
      // in the original TXT source.

      if (surahId === 1) {
        if (ayahNumber === 1) {
          translation = supplement.text;
        } else if (ayahNumber === 7) {
          translation = group.ayahs.get(6) + " " + group.ayahs.get(7);
        } else {
          translation = group.ayahs.get(ayahNumber - 1);
        }
      } else {
        translation = group.ayahs.get(ayahNumber);
      }

      const key = `${surahId}:${ayahNumber}`;

      assert(
        isValidText(translation),
        `Missing or invalid translation: ${key}`,
      );

      assert(!Object.hasOwn(output, key), `Duplicate output key: ${key}`);

      output[key] = {
        t: translation,
      };

      totalAyahs++;
    }
  }

  assert(
    totalAyahs === EXPECTED_AYAH_COUNT,
    "Final translation count mismatch",
  );

  assert(
    Object.keys(output).length === EXPECTED_AYAH_COUNT,
    "Final JSON key count mismatch",
  );

  console.log("✅ Al-Fatiha mapping applied");
  console.log("✅ All 114 Surahs validated");
  console.log("✅ All 6236 Ayahs validated");

  return output;
}

// ======================================================
// MAIN CONVERSION PROCESS
// ======================================================

function main() {
  console.log("Starting Bhutvi translation conversion...");

  assert(
    !fs.existsSync(OUTPUT_PATH),
    "Output JSON already exists. Accidental overwrite prevented.",
  );

  const arabicMapping = loadArabicMapping();
  const groups = parseOriginalTranslation();
  const supplement = loadBismillahSupplement();

  const output = convertTranslation(groups, arabicMapping, supplement);

  // Verify original sources again before writing.

  readVerifiedFile(SOURCE_PATH, EXPECTED_SOURCE_SHA256);

  readVerifiedFile(ARABIC_PATH, EXPECTED_ARABIC_SHA256);

  const json = JSON.stringify(output, null, 2) + "\n";
  const outputBuffer = Buffer.from(json, "utf8");

  // Exclusive file creation prevents overwrite.

  fs.writeFileSync(OUTPUT_PATH, outputBuffer, { flag: "wx" });

  console.log("✅ JSON dataset generated successfully");
  console.log("Output:", OUTPUT_PATH);
  console.log("Output SHA-256:", sha256(outputBuffer));

  console.log("Supplementary source:", supplement.sourceUrl);

  console.log("⚠ Surah 37 heading identity requires review");

  console.log(
    "⚠ Development only — original edition and public release approval pending",
  );
}

try {
  main();
} catch (error) {
  console.error("❌ Conversion failed:");
  console.error(error.message);
  process.exitCode = 1;
}
