import { createHash } from "node:crypto";
import {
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

const QURAN_PATH = resolve(ROOT, "datasets/quran/quran-uthmani.txt");

const QURAN_METADATA_PATH = resolve(ROOT, "datasets/quran/quran-data.xml");

const SURAH_PATH = resolve(ROOT, "src/data/quran/surahs.json");

const ARABIC_NAMES_PATH = resolve(
  ROOT,
  "src/data/quran/surah-arabic-names.json",
);

const OUTPUT_DIR = resolve(ROOT, "assets/database");

const OUTPUT_PATH = resolve(OUTPUT_DIR, "quran-content-v2.db");

const TEMP_PATH = resolve(OUTPUT_DIR, "quran-content-v2.tmp.db");

const EXPECTED_HASH =
  "7F30C647331A61100EBF24A80507DC0FCDD9F2DF97F1312B5B2DFCB982A7F326";

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
}

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

// Read Parah boundaries from official Tanzil metadata.

function readJuzBoundaries(ayahs) {
  const metadataBuffer = readFileSync(QURAN_METADATA_PATH);

  const metadataHash = createHash("sha256")
    .update(metadataBuffer)
    .digest("hex")
    .toUpperCase();

  const xml = new TextDecoder("utf-8", {
    fatal: true,
  }).decode(metadataBuffer);

  const juzSection = xml.match(/<juzs\b[^>]*>([\s\S]*?)<\/juzs\s*>/);

  assert(juzSection, "Tanzil Juz metadata section missing.");

  const records = [...juzSection[1].matchAll(/<juz\b([^>]*?)\/\s*>/g)];

  assert(records.length === 30, `Expected 30 Parahs, found ${records.length}.`);

  const ayahReferenceMap = new Map(
    ayahs.map((ayah) => [`${ayah.surahId}:${ayah.ayahNumber}`, ayah.id]),
  );

  const juzs = records.map((record, position) => {
    const attributes = Object.fromEntries(
      [...record[1].matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g)].map((match) => [
        match[1],
        match[3],
      ]),
    );

    const id = Number(attributes.index);
    const startSurahId = Number(attributes.sura);
    const startAyahNumber = Number(attributes.aya);

    assert(id === position + 1, `Invalid Parah sequence at ${position + 1}.`);

    assert(
      Number.isInteger(startSurahId) &&
        startSurahId >= 1 &&
        startSurahId <= 114,
      `Invalid starting Surah for Parah ${id}.`,
    );

    assert(
      Number.isInteger(startAyahNumber) && startAyahNumber > 0,
      `Invalid starting Ayah for Parah ${id}.`,
    );

    const startAyahId = ayahReferenceMap.get(
      `${startSurahId}:${startAyahNumber}`,
    );

    assert(
      startAyahId !== undefined,
      `Starting Ayah not found for Parah ${id}.`,
    );

    return {
      id,
      startSurahId,
      startAyahNumber,
      startAyahId,
    };
  });

  assert(
    juzs[0].startAyahId === 1,
    "First Parah must start from the first Ayah.",
  );

  let previousEnd = 0;
  let totalAyahs = 0;

  const verifiedJuzs = juzs.map((juz, index) => {
    const nextJuz = juzs[index + 1];

    const endAyahId = nextJuz ? nextJuz.startAyahId - 1 : ayahs.length;

    assert(
      endAyahId >= juz.startAyahId && endAyahId <= ayahs.length,
      `Invalid Ayah range for Parah ${juz.id}.`,
    );

    assert(
      juz.startAyahId === previousEnd + 1,
      `Missing or overlapping Ayahs at Parah ${juz.id}.`,
    );

    const count = endAyahId - juz.startAyahId + 1;

    const endAyah = ayahs[endAyahId - 1];

    previousEnd = endAyahId;
    totalAyahs += count;

    return {
      ...juz,
      endAyahId,
      endSurahId: endAyah.surahId,
      endAyahNumber: endAyah.ayahNumber,
      totalAyahs: count,
    };
  });

  assert(
    totalAyahs === 6236 && previousEnd === 6236,
    "Parah coverage verification failed.",
  );

  console.log("✅ All 30 Parah boundaries verified");
  console.log("✅ All 6236 Ayahs covered without overlap");

  return {
    juzs: verifiedJuzs,
    metadataHash,
  };
}

function buildDatabase() {
  console.log("Starting Quran database V2 build...");

  // 1. Verify original Quran dataset fingerprint.

  const sourceBuffer = readFileSync(QURAN_PATH);

  const actualHash = createHash("sha256")
    .update(sourceBuffer)
    .digest("hex")
    .toUpperCase();

  assert(actualHash === EXPECTED_HASH, "Quran dataset fingerprint mismatch.");

  console.log("✅ Original dataset fingerprint verified");

  const sourceText = new TextDecoder("utf-8", {
    fatal: true,
  }).decode(sourceBuffer);

  const lines = sourceText.split(/\r?\n/);

  // 2. Preserve copyright information.

  const copyrightNotice = lines
    .filter((line) => line.startsWith("#"))
    .join("\n");

  assert(
    copyrightNotice.includes("Tanzil Project"),
    "Tanzil copyright notice missing.",
  );

  assert(
    copyrightNotice.includes("Version 1.1"),
    "Unexpected Quran dataset version.",
  );

  // 3. Read existing Surah metadata.

  const surahs = readJson(SURAH_PATH);
  const arabicResponse = readJson(ARABIC_NAMES_PATH);

  assert(
    Array.isArray(surahs) && surahs.length === 114,
    "Invalid Surah metadata.",
  );

  assert(
    Array.isArray(arabicResponse.data) && arabicResponse.data.length === 114,
    "Invalid Arabic Surah metadata.",
  );

  const surahMap = new Map(surahs.map((surah) => [surah.id, surah]));

  const arabicMap = new Map(
    arabicResponse.data.map((surah) => [surah.number, surah]),
  );

  assert(surahMap.size === 114, "Duplicate Surah metadata.");
  assert(arabicMap.size === 114, "Duplicate Arabic metadata.");

  // 4. Parse original Quranic text.

  const ayahs = [];

  for (const line of lines) {
    if (line.trim() === "" || line.startsWith("#")) {
      continue;
    }

    const match = line.match(/^(\d+)\|(\d+)\|(.+)$/u);

    assert(match, "Invalid Quran dataset record.");

    ayahs.push({
      id: ayahs.length + 1,
      surahId: Number(match[1]),
      ayahNumber: Number(match[2]),
      textArabic: match[3],
    });
  }

  assert(ayahs.length === 6236, `Expected 6236 Ayahs, found ${ayahs.length}.`);

  // 5. Verify Surah metadata and Ayah numbering.

  let cursor = 0;

  for (let surahId = 1; surahId <= 114; surahId++) {
    const surah = surahMap.get(surahId);
    const arabic = arabicMap.get(surahId);

    assert(surah, `Missing Surah ${surahId}.`);
    assert(arabic, `Missing Arabic name ${surahId}.`);

    assert(
      isText(arabic.name) &&
        isText(surah.transliteration) &&
        isText(surah.translation),
      `Invalid names for Surah ${surahId}.`,
    );

    assert(
      ["meccan", "medinan"].includes(surah.type),
      `Invalid revelation type for Surah ${surahId}.`,
    );

    assert(
      Number.isInteger(surah.total_verses) &&
        surah.total_verses > 0 &&
        surah.total_verses === arabic.numberOfAyahs,
      `Ayah count mismatch for Surah ${surahId}.`,
    );

    for (let number = 1; number <= surah.total_verses; number++) {
      const ayah = ayahs[cursor];

      assert(
        ayah && ayah.surahId === surahId && ayah.ayahNumber === number,
        `Invalid Ayah sequence: ${surahId}:${number}`,
      );

      cursor++;
    }
  }

  assert(cursor === 6236, "Incomplete Quran sequence.");

  console.log("✅ All 114 Surahs verified");
  console.log("✅ All 6236 Ayahs verified");

  // 6. Read and verify Parah boundaries.

  const { juzs, metadataHash } = readJuzBoundaries(ayahs);

  // 7. Prepare database output.

  mkdirSync(OUTPUT_DIR, { recursive: true });

  assert(
    !existsSync(OUTPUT_PATH),
    "V2 database already exists. Review before rebuilding.",
  );

  if (existsSync(TEMP_PATH)) {
    rmSync(TEMP_PATH);
  }

  const db = new DatabaseSync(TEMP_PATH);

  try {
    db.exec(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE surahs (
        id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 114),
        name_arabic TEXT NOT NULL,
        name_english TEXT NOT NULL,
        meaning_english TEXT NOT NULL,
        revelation_type TEXT NOT NULL
          CHECK (revelation_type IN ('meccan', 'medinan')),
        total_ayahs INTEGER NOT NULL CHECK (total_ayahs > 0)
      );

      CREATE TABLE ayahs (
        id INTEGER PRIMARY KEY,
        surah_id INTEGER NOT NULL,
        ayah_number INTEGER NOT NULL CHECK (ayah_number > 0),
        text_arabic TEXT NOT NULL,

        UNIQUE (surah_id, ayah_number),

        FOREIGN KEY (surah_id)
          REFERENCES surahs(id)
      );

      CREATE TABLE juz (
        id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 30),

        start_surah_id INTEGER NOT NULL,
        start_ayah_number INTEGER NOT NULL,
        start_ayah_id INTEGER NOT NULL UNIQUE,

        end_surah_id INTEGER NOT NULL,
        end_ayah_number INTEGER NOT NULL,
        end_ayah_id INTEGER NOT NULL UNIQUE,

        total_ayahs INTEGER NOT NULL CHECK (total_ayahs > 0),

        CHECK (start_ayah_id <= end_ayah_id),

        CHECK (
          total_ayahs = end_ayah_id - start_ayah_id + 1
        ),

        FOREIGN KEY (start_surah_id, start_ayah_number)
          REFERENCES ayahs(surah_id, ayah_number),

        FOREIGN KEY (end_surah_id, end_ayah_number)
          REFERENCES ayahs(surah_id, ayah_number),

        FOREIGN KEY (start_ayah_id)
          REFERENCES ayahs(id),

        FOREIGN KEY (end_ayah_id)
          REFERENCES ayahs(id)
      );

      CREATE TABLE dataset_metadata (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);

    const insertSurah = db.prepare(`
      INSERT INTO surahs (
        id,
        name_arabic,
        name_english,
        meaning_english,
        revelation_type,
        total_ayahs
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    const insertAyah = db.prepare(`
      INSERT INTO ayahs (
        id,
        surah_id,
        ayah_number,
        text_arabic
      ) VALUES (?, ?, ?, ?)
    `);

    const insertJuz = db.prepare(`
      INSERT INTO juz (
        id,
        start_surah_id,
        start_ayah_number,
        start_ayah_id,
        end_surah_id,
        end_ayah_number,
        end_ayah_id,
        total_ayahs
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMetadata = db.prepare(`
      INSERT INTO dataset_metadata (key, value)
      VALUES (?, ?)
    `);

    db.exec("BEGIN TRANSACTION;");

    try {
      // 8. Import Surahs.

      for (let id = 1; id <= 114; id++) {
        const surah = surahMap.get(id);
        const arabic = arabicMap.get(id);

        insertSurah.run(
          id,
          arabic.name,
          surah.transliteration,
          surah.translation,
          surah.type,
          surah.total_verses,
        );
      }

      // 9. Import original Quranic text.

      for (const ayah of ayahs) {
        insertAyah.run(ayah.id, ayah.surahId, ayah.ayahNumber, ayah.textArabic);
      }

      // 10. Import verified Parah boundaries.

      for (const juz of juzs) {
        insertJuz.run(
          juz.id,
          juz.startSurahId,
          juz.startAyahNumber,
          juz.startAyahId,
          juz.endSurahId,
          juz.endAyahNumber,
          juz.endAyahId,
          juz.totalAyahs,
        );
      }

      // 11. Preserve metadata and copyright.

      const metadata = {
        source: "Tanzil Project",
        source_url: "https://tanzil.net/",
        source_version: "1.1",
        text_type: "Uthmani",
        license: "Creative Commons Attribution 3.0",
        copyright_notice: copyrightNotice,
        source_sha256: actualHash,

        surah_count: "114",
        ayah_count: "6236",
        juz_count: "30",

        content_version: "2",

        surah_metadata_source: "https://quran-json.risanb.com/",

        arabic_names_source: "https://api.alquran.cloud/v1/surah",

        juz_metadata_source:
          "https://tanzil.net/res/text/metadata/quran-data.xml",

        juz_metadata_sha256: metadataHash,
      };

      for (const [key, value] of Object.entries(metadata)) {
        insertMetadata.run(key, value);
      }

      // 12. Verify imported record counts.

      const storedSurahs = db
        .prepare("SELECT COUNT(*) AS total FROM surahs")
        .get();

      const storedAyahs = db
        .prepare("SELECT COUNT(*) AS total FROM ayahs")
        .get();

      const storedJuzs = db.prepare("SELECT COUNT(*) AS total FROM juz").get();

      assert(storedSurahs.total === 114, "Imported Surah count mismatch.");

      assert(storedAyahs.total === 6236, "Imported Ayah count mismatch.");

      assert(storedJuzs.total === 30, "Imported Parah count mismatch.");

      // 13. Compare every stored Ayah with original text.

      const storedRecords = db
        .prepare(
          `
        SELECT id, surah_id, ayah_number, text_arabic
        FROM ayahs
        ORDER BY id
      `,
        )
        .all();

      for (let i = 0; i < ayahs.length; i++) {
        const original = ayahs[i];
        const stored = storedRecords[i];

        assert(
          stored.id === original.id &&
            stored.surah_id === original.surahId &&
            stored.ayah_number === original.ayahNumber &&
            stored.text_arabic === original.textArabic,
          `Imported Quran text mismatch at Ayah ${original.id}.`,
        );
      }

      // 14. Verify stored Parah boundaries.

      const storedBoundaries = db
        .prepare(
          `
        SELECT *
        FROM juz
        ORDER BY id
      `,
        )
        .all();

      let coveredAyahs = 0;

      for (let i = 0; i < juzs.length; i++) {
        const original = juzs[i];
        const stored = storedBoundaries[i];

        assert(
          stored.id === original.id &&
            stored.start_surah_id === original.startSurahId &&
            stored.start_ayah_number === original.startAyahNumber &&
            stored.start_ayah_id === original.startAyahId &&
            stored.end_surah_id === original.endSurahId &&
            stored.end_ayah_number === original.endAyahNumber &&
            stored.end_ayah_id === original.endAyahId &&
            stored.total_ayahs === original.totalAyahs,
          `Stored boundary mismatch for Parah ${original.id}.`,
        );

        const range = db
          .prepare(
            `
          SELECT COUNT(*) AS total
          FROM ayahs
          WHERE id BETWEEN ? AND ?
        `,
          )
          .get(stored.start_ayah_id, stored.end_ayah_id);

        assert(
          range.total === stored.total_ayahs,
          `Ayah count mismatch for Parah ${stored.id}.`,
        );

        coveredAyahs += range.total;
      }

      assert(
        coveredAyahs === 6236,
        "Complete Parah coverage verification failed.",
      );

      // 15. Verify database integrity.

      const integrity = db.prepare("PRAGMA integrity_check").get();

      assert(
        integrity.integrity_check === "ok",
        "Database integrity check failed.",
      );

      const violations = db.prepare("PRAGMA foreign_key_check").all();

      assert(violations.length === 0, "Foreign key violations detected.");

      db.exec("COMMIT;");

      console.log("✅ All 114 Surahs imported");
      console.log("✅ All 6236 Ayahs imported");
      console.log("✅ All 30 Parahs imported");
      console.log("✅ Complete Parah coverage verified");
      console.log("✅ Original Arabic text preserved");
      console.log("✅ Copyright and source metadata preserved");
      console.log("✅ Database integrity verified");
    } catch (error) {
      db.exec("ROLLBACK;");
      throw error;
    }
  } finally {
    db.close();
  }

  renameSync(TEMP_PATH, OUTPUT_PATH);

  console.log("✅ Quran database V2 built successfully");
  console.log("Database location:", OUTPUT_PATH);
}

try {
  buildDatabase();
} catch (error) {
  if (existsSync(TEMP_PATH)) {
    rmSync(TEMP_PATH);
  }

  console.error("❌ Quran database build failed:", error.message);

  process.exitCode = 1;
}
