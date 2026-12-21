import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import {
  createMuwattaSource,
  loadMuwattaSnapshot,
} from "./adapters/muwatta-yahya.mjs";

const root = process.cwd();

const registry = "scripts/hadith-content-sources.json";
const builder = "scripts/adapters/hadith-database-builder.mjs";
const schema = "scripts/adapters/hadith-schema.mjs";
const build = "scripts/build-hadith-content.mjs";

const connection = "src/database/hadithConnection.ts";
const repository = "src/database/repositories/hadithRepository.ts";

const screen = "src/features/hadith/HadithScreen.tsx";
const kitabs = "src/features/hadith/HadithKitabsScreen.tsx";
const reader = "src/features/hadith/HadithReaderScreen.tsx";

const oldDB = "assets/database/hadith-content.dev.r8.db";
const newDB = "assets/database/hadith-content.dev.r9.db";

const read = (file) => fs.readFileSync(file, "utf8");

const hash = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex");

const changes = new Map();
const originals = new Map();

function edit(file, callback) {
  const original = read(file);

  originals.set(file, original);

  const updated = callback(original.replace(/\r\n/g, "\n"));

  changes.set(
    file,
    original.includes("\r\n") ? updated.replace(/\n/g, "\r\n") : updated,
  );
}

function replace(text, from, to) {
  assert.equal(
    text.split(from).length,
    2,
    "Code anchor missing or duplicated: " + from,
  );

  return text.replace(from, () => to);
}

console.log("\nMUWATTA IMAM MALIK R9 INTEGRATION\n");

assert.equal(
  hash(oldDB),
  "a3d76c772adbb14e2592da1a8f9f3e0b1671c295a6f0755368fe963f090eedf7",
  "Unexpected R8 database",
);

assert(!fs.existsSync(newDB), "R9 already exists");

const config = JSON.parse(read(registry));

assert.equal(config.contentRevision, 8);
assert.equal(config.sources.length, 6);

const datasetRoot =
  process.env[config.datasetRoot.environmentVariable] ||
  config.datasetRoot.defaultPath;

const source = createMuwattaSource(datasetRoot);

const snapshot = loadMuwattaSnapshot(source, datasetRoot);

assert.equal(source.snapshot.id, "development-1852-69bdf622c17ffee4");

console.log("MUWATTA SNAPSHOT: PASS");

// REGISTRY

config.contentRevision = 9;
config.database.developmentPath = newDB;
config.sources.push(source);

edit(registry, () => JSON.stringify(config, null, 2) + "\n");

// DATABASE SCHEMA

edit(schema, (s) => {
  s = replace(s, "arabic_with_sanad BLOB NOT NULL", "arabic_with_sanad BLOB");

  s = replace(
    s,
    "arabic_utf8_bytes INTEGER NOT NULL",
    "arabic_utf8_bytes INTEGER",
  );

  s = replace(s, "arabic_sha256 TEXT NOT NULL", "arabic_sha256 TEXT");

  s = replace(
    s,
    "grade_by TEXT,",
    `grade_by TEXT,

    muwatta_json TEXT
      CHECK (
        muwatta_json IS NULL OR
        (
          edition_id = 'muwatta_malik_yahya_iub'
          AND json_valid(muwatta_json)
        )
      ),

    CHECK (
      (
        arabic_with_sanad IS NOT NULL
        AND arabic_utf8_bytes IS NOT NULL
        AND arabic_sha256 IS NOT NULL
      )
      OR (
        edition_id = 'muwatta_malik_yahya_iub'
        AND hadith_number IS NOT NULL
        AND hadith_number = '1179'
        AND arabic_with_sanad IS NULL
        AND arabic_utf8_bytes IS NULL
        AND arabic_sha256 IS NULL
      )
    ),`,
  );

  s = replace(
    s,
    "(grade IS NULL AND grade_by IS NULL)",
    `(grade IS NULL AND grade_by IS NULL)
      OR (
        edition_id = 'muwatta_malik_yahya_iub'
        AND grade IS NOT NULL
        AND length(trim(grade)) > 0
        AND grade_by IS NULL
      )`,
  );

  return s;
});

// DATABASE BUILDER

edit(builder, (s) => {
  s = 'import { loadMuwattaSnapshot } from "./muwatta-yahya.mjs";\n' + s;

  s = replace(
    s,
    '  "jami_tirmidhi",',
    `  "jami_tirmidhi",
  "muwatta_malik_yahya",`,
  );

  s = replace(
    s,
    "const snapshot = loadHadithSnapshot(source, datasetRoot);",
    `const snapshot =
      source.id === "muwatta_malik_yahya"
        ? loadMuwattaSnapshot(source, datasetRoot)
        : loadHadithSnapshot(source, datasetRoot);`,
  );

  s = replace(
    s,
    '      "grade_by",',
    `      "grade_by",
      "muwatta_json",`,
  );

  s = replace(
    s,
    "const arabic = compressHadithText(record.arabicWithSanad);",
    `const arabic = record.arabicWithSanad == null
      ? null
      : compressHadithText(record.arabicWithSanad);`,
  );

  s = replace(s, "arabic.blob,", "arabic?.blob ?? null,");

  s = replace(s, "arabic.utf8Bytes,", "arabic?.utf8Bytes ?? null,");

  s = replace(s, "arabic.sha256,", "arabic?.sha256 ?? null,");

  s = replace(
    s,
    `record.gradeBy ?? null,
    );`,
    `record.gradeBy ?? null,

      snapshot.collectionId === "muwatta_malik_yahya"
        ? JSON.stringify({
            missing: record.missing ?? false,
            status: record.status ?? null,
            parts: record.parts ?? [],
            urduSource: record.urduSource ?? null,
          })
        : null,
    );`,
  );

  s = replace(
    s,
    "statistics.arabicRecords++;",
    "if (arabic) statistics.arabicRecords++;",
  );

  s = replace(
    s,
    "statistics.arabicOriginalBytes += arabic.utf8Bytes;",
    "statistics.arabicOriginalBytes += arabic?.utf8Bytes ?? 0;",
  );

  s = replace(
    s,
    "statistics.arabicCompressedBytes += arabic.blob.byteLength;",
    "statistics.arabicCompressedBytes += arabic?.blob.byteLength ?? 0;",
  );

  s = replace(
    s,
    "decompressHadithText(arabic),",
    "arabic.blob === null ? null : decompressHadithText(arabic),",
  );

  s = replace(
    s,
    `losslessRoundTrips++;

      for (const translation`,
    `if (arabic.blob !== null) losslessRoundTrips++;

      for (const translation`,
  );

  s = replace(
    s,
    "plan.totals.hadiths + plan.totals.translations,",
    "statistics.arabicRecords + plan.totals.translations,",
  );

  return s;
});

// BUILD PATH

edit(build, (s) => replace(s, ".dev.r8.db", ".dev.r9.db"));

// APP DATABASE CONNECTION

edit(connection, (s) => {
  s = replace(s, "const CONTENT_REVISION = 8;", "const CONTENT_REVISION = 9;");

  return replace(s, ".dev.r8.db", ".dev.r9.db");
});

// HADITH REPOSITORY

edit(repository, (s) => {
  s = replace(
    s,
    "  grade_by: string | null;",
    `  grade_by: string | null;
  muwatta_json: string | null;`,
  );

  s = replace(
    s,
    "    h.grade_by,",
    `    h.grade_by,
    h.muwatta_json,`,
  );

  s = replace(
    s,
    "function mapHadith(row: HadithRow): HadithRecord {",
    `function mapHadith(row: HadithRow): HadithRecord {
  if (row.edition_id === "muwatta_malik_yahya_iub") {
    const extra = JSON.parse(row.muwatta_json ?? "{}") as {
      missing?: boolean;
      status?: string | null;
      parts?: {
        partNumber: string;
        arabicWithSanad?: string | null;
        urduWithoutSanad?: string | null;
      }[];
    };

    const missing = extra.missing === true;

    const arabic: string[] = [];
    const urdu: string[] = [];

    if (missing) {
      arabic.push(extra.status ?? "زیرِ تحقیق");
      urdu.push(extra.status ?? "زیرِ تحقیق");
    } else {
      arabic.push(
        decodeHadithText(
          row.arabic_hex,
          row.arabic_utf8_bytes,
        ),
      );

      if (
        row.urdu_hex !== null &&
        row.urdu_utf8_bytes !== null
      ) {
        urdu.push(
          decodeHadithText(
            row.urdu_hex,
            row.urdu_utf8_bytes,
          ),
        );
      } else {
        urdu.push("اردو ترجمہ دستیاب نہیں");
      }

      for (const part of extra.parts ?? []) {
        const label = "[" + part.partNumber + "]";

        if (part.arabicWithSanad) {
          arabic.push(
            label + "\\n" + part.arabicWithSanad,
          );
        }

        if (part.urduWithoutSanad) {
          urdu.push(
            label + "\\n" + part.urduWithoutSanad,
          );
        }
      }
    }

    const urduReading = urdu.join("\\n\\n");

    return {
      id: row.id,
      editionId: row.edition_id,
      kitabId: row.kitab_id,
      hadithNumber: row.hadith_number,
      displayOrder: row.display_order,

      arabicWithSanad: arabic.join("\\n\\n"),

      urduReading,
      urduWithoutSanad: urduReading,

      grade: row.grade,
      gradeBy: row.grade_by,

      urduTranslationSourceId:
        row.urdu_translation_source_id ?? "",

      urduTranslatorName:
        row.urdu_translator_name ?? "",

      urduTranslatorNameUrdu:
        row.urdu_translator_name_urdu,
    };
  }
`,
  );

  return s;
});

// COLLECTION SCREEN

edit(screen, (s) =>
  replace(
    s,
    "] as const;",
    `  {
    id: "muwatta_malik_yahya",
    nameUrdu: "موطا امام مالک (روایت یحییٰ)",
    nameEnglish: "Muwatta Imam Malik (Yahya)",
  },
] as const;`,
  ),
);

// KITABS SCREEN

edit(kitabs, (s) => {
  s = replace(
    s,
    "] as const;",
    `  {
    id: "muwatta_malik_yahya",
    bookArabic: "الموطأ برواية يحيى",
    authorArabic: "مالك بن أنس",
    lifespan: "93–179",
  },
] as const;`,
  );

  s = replace(
    s,
    'if (collectionId === "sahih_bukhari") {',
    `if (collectionId === "muwatta_malik_yahya") {
    if (!item.grade) return undefined;

    return item.gradeBy
      ? item.gradeBy + " — " + item.grade
      : item.grade;
  }

  if (collectionId === "sahih_bukhari") {`,
  );

  return s;
});

// READER SCREEN

edit(reader, (s) =>
  replace(
    s,
    'if (collection?.id === "sahih_bukhari") {',
    `if (collection?.id === "muwatta_malik_yahya") {
      if (!item.grade) return undefined;

      return item.gradeBy
        ? item.gradeBy + " — " + item.grade
        : item.grade;
    }

    if (collection?.id === "sahih_bukhari") {`,
  ),
);

// ISOLATED R9 BUILD

const stage = fs.mkdtempSync(path.join(root, ".r9-build-"));

fs.cpSync(path.join(root, "scripts"), path.join(stage, "scripts"), {
  recursive: true,
});

fs.mkdirSync(path.join(stage, "assets/database"), { recursive: true });

for (const [file, content] of changes) {
  const target = path.join(stage, file);

  fs.mkdirSync(path.dirname(target), {
    recursive: true,
  });

  fs.writeFileSync(target, content, "utf8");
}

console.log("BUILDING R9 DATABASE...");

execFileSync(process.execPath, [build, "--development"], {
  cwd: stage,
  stdio: "inherit",
});

const stagedDB = path.join(stage, newDB);

const db = new DatabaseSync(stagedDB, {
  readOnly: true,
});

let summary;

try {
  const count = (sql) => db.prepare(sql).get().total;

  summary = {
    collections: count("SELECT COUNT(*) total FROM hadith_collections"),

    kitabs: count("SELECT COUNT(*) total FROM hadith_kitabs"),

    records: count("SELECT COUNT(*) total FROM hadith_records"),

    translations: count("SELECT COUNT(*) total FROM hadith_translations"),

    grades: count(
      "SELECT COUNT(*) total FROM hadith_records WHERE grade IS NOT NULL",
    ),

    parts: count(`
      SELECT SUM(
        json_array_length(muwatta_json, '$.parts')
      ) total
      FROM hadith_records
      WHERE edition_id = 'muwatta_malik_yahya_iub'
    `),
  };

  assert.deepEqual(summary, {
    collections: 7,
    kitabs: 402,
    records: 36310,
    translations: 36306,
    grades: 20651,
    parts: 730,
  });

  const missing = db
    .prepare(
      `
    SELECT
      arabic_with_sanad,
      grade,
      json_extract(muwatta_json, '$.status') AS status
    FROM hadith_records
    WHERE edition_id = 'muwatta_malik_yahya_iub'
      AND hadith_number = '1179'
  `,
    )
    .get();

  assert.equal(missing.status, "زیرِ تحقیق");
  assert.equal(missing.arabic_with_sanad, null);
  assert.equal(missing.grade, null);

  assert.equal(
    db.prepare("PRAGMA integrity_check").get().integrity_check,
    "ok",
  );
} finally {
  db.close();
}

// BACKUP AND PUBLICATION

const backup = fs.mkdtempSync(path.join(root, ".r9-backup-"));

for (const [file, original] of originals) {
  assert.equal(read(file), original, "File changed during build: " + file);

  const destination = path.join(backup, file);

  fs.mkdirSync(path.dirname(destination), {
    recursive: true,
  });

  fs.copyFileSync(file, destination);
}

const written = [];
let published = false;

try {
  fs.copyFileSync(stagedDB, newDB, fs.constants.COPYFILE_EXCL);

  published = true;

  assert.equal(hash(newDB), hash(stagedDB));

  for (const [file, content] of changes) {
    written.push(file);

    fs.writeFileSync(file, content, "utf8");

    console.log("[UPDATED]", file);
  }
} catch (error) {
  for (const file of written.reverse()) {
    fs.copyFileSync(path.join(backup, file), file);
  }

  if (published) {
    fs.rmSync(newDB, { force: true });
  }

  throw error;
}

fs.rmSync(stage, {
  recursive: true,
  force: true,
});

console.log("\n===== FINAL R9 SUMMARY =====");

console.table(summary);

console.log("CONTENT REVISION: 9");
console.log("MUWATTA KITABS: 46");
console.log("MUWATTA RECORDS: 1852");
console.log("MUWATTA GRADES: 1843");
console.log("1179: زیرِ تحقیق");
console.log("R8 DATABASE PRESERVED: YES");
console.log("DATABASE:", newDB);
console.log("BACKUP:", backup);
console.log("DEVELOPMENT ONLY: YES");
console.log("R9 INTEGRATION PASS");
