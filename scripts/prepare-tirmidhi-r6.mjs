import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const mode = process.argv[2];

assert(
  process.argv.length === 3 && ["--check", "--apply"].includes(mode),
  "Use --check or --apply",
);

const read = (f) => fs.readFileSync(f, "utf8");

const sha = (b) => createHash("sha256").update(b).digest("hex");

const json = (x) => JSON.stringify(x, null, 2) + "\n";

const reg = "scripts/hadith-content-sources.json";

const build = "scripts/build-hadith-content.mjs";

const adapter = "scripts/adapters/hadith-snapshot-adapter.mjs";

const builder = "scripts/adapters/hadith-database-builder.mjs";

const conn = "src/database/hadithConnection.ts";

const ui = "src/features/hadith/";

const card = ui + "components/HadithCard.tsx";

const old = "hadith-content.dev.r5.db";
const next = "hadith-content.dev.r6.db";

const target = "assets/database/" + next;

const cfg = JSON.parse(read(reg));

console.log("\nJAMI TIRMIDHI R6 INTEGRATION");

// ========================================
// EXISTING R5 CONFIGURATION
// ========================================

assert.equal(cfg.contentRevision, 5);
assert.equal(cfg.schemaVersion, 2);
assert.equal(cfg.sources.length, 5);

assert.equal(cfg.database.developmentOnly, true);

assert.equal(cfg.database.compression.algorithm, "deflate-raw");

assert.equal(cfg.database.compression.level, 9);

assert.equal(cfg.database.developmentPath, "assets/database/" + old);

assert(fs.existsSync(cfg.database.developmentPath));

assert(!fs.existsSync(target), "R6 already exists. Overwriting disabled.");

console.log("EXISTING R5 CONFIGURATION: PASS");
console.log("COMPRESSION: DEFLATE-RAW");
console.log("COMPRESSION LEVEL: 9");

// ========================================
// DATASET LOCATION
// ========================================

const root = path.resolve(
  process.env.KITAB_SUNNAT_HADITH_ROOT || cfg.datasetRoot.defaultPath,
);

const dir = path.join(root, "Jami Tirmidhi JSON");

const k = fs.readFileSync(path.join(dir, "kitabs.json"));

const h = fs.readFileSync(
  path.join(dir, "records/hadiths.dev-092215ad785e.json"),
);

// ========================================
// SHA256 VERIFICATION
// ========================================

assert.equal(
  sha(k),
  "8cbefd56c598b00a7f4fbaa3c2c7ad273e2b1075017e0ae163be4d69567b5cda",
);

assert.equal(
  sha(h),
  "092215ad785e8abac0b2bd6bc9762e7b1df443ba7c6ba0a9b3ed6e3832f29c08",
);

console.log("KITABS SHA256: PASS");
console.log("HADITHS SHA256: PASS");

const books = JSON.parse(k);
const rows = JSON.parse(h);

assert.equal(books.length, 50);
assert.equal(rows.length, 3956);

// ========================================
// KITAB AND HADITH VERIFICATION
// ========================================

let pos = 1;

const counts = {};

for (const [i, b] of books.entries()) {
  assert.equal(b.kitabId, i + 1);

  assert.equal(b.startHadithNumber, pos);

  assert(b.endHadithNumber >= pos && b.endHadithNumber <= 3956);

  for (; pos <= b.endHadithNumber; pos++) {
    const r = rows[pos - 1];

    assert.equal(r.hadithNumber, pos);

    assert.equal(r.kitabId, b.kitabId);

    assert(r.arabicWithSanad.trim() && r.urduWithoutSanad.trim());

    assert(
      (r.grade === null && r.gradeBy === null) ||
        (r.grade?.trim() && r.gradeBy?.trim()),
    );

    const key = r.gradeBy ?? "pending";

    counts[key] = (counts[key] || 0) + 1;
  }
}

assert.equal(pos, 3957);

assert.deepEqual(counts, {
  "الإمام الترمذي": 3221,
  "الإمام البخاري": 6,
  "الشيخ محمد ناصر الدين الألباني": 225,
  "الشيخ زبير علي زئي": 26,
  pending: 478,
});

console.table(counts);

console.log("KITAB MAPPING: PASS");
console.log("HADITH NUMBERING: PASS");
console.log("GRADING STRUCTURE: PASS");

// ========================================
// COLLECTION CONFIGURATION
// ========================================

const id = "jami_tirmidhi";

const edition = id + "_iub";

const fare = "urdu_abdul_rahman_farewai";

assert(!cfg.sources.some((s) => s.id === id));

// Reuse single-translator configuration

const src = structuredClone(
  cfg.sources.find((s) => s.id === "sunan_abu_dawood"),
);

assert.equal(src.translations.length, 1);

assert.equal(src.translations[0].sourceTranslatorId, fare);

assert(!src.translationSelectorField);

const hash = sha(Buffer.concat([k, h]));

const sid = "development-3956-" + hash.slice(0, 16);

const directory = "Jami Tirmidhi JSON/snapshots/" + sid;

const info = (name, b) => ({
  name,
  bytes: b.length,
  sha256: sha(b),
});

const files = {
  kitabs: info("kitabs.json", k),
  hadiths: info("hadiths.json", h),
};

Object.assign(src, {
  id,

  displayOrder: 6,

  expectedKitabCount: 50,

  expectedHadithCount: 3956,

  name: {
    arabic: "جامع الترمذي",
    urdu: "جامع ترمذی",
    english: "Jami Tirmidhi",
  },

  author: {
    arabic: "محمد بن عيسى الترمذي",
    urdu: "امام محمد بن عیسیٰ ترمذی",
    english: "Muhammad ibn Isa al-Tirmidhi",
  },
});

src.edition.id = edition;

src.numbering.lastHadithNumber = 3956;

Object.assign(src.translations[0], {
  id: edition + "_" + fare,

  expectedHadithCount: 3956,
});

Object.assign(src.snapshot, {
  id: sid,
  directory,
  datasetHash: hash,
  files,
});

cfg.sources.push(src);

cfg.contentRevision = 6;

cfg.database.developmentPath = target;

// ========================================
// SNAPSHOT VERIFICATION REPORT
// ========================================

const report = {
  schemaVersion: 1,

  collectionId: id,

  snapshotId: sid,

  datasetHash: hash,

  translatorId: fare,

  fallbackHadithNumbers: [],

  structurallyComplete: true,

  developmentOnly: true,

  redistributionApproved: false,

  independentContentAuditComplete: false,

  approvedForPublicRelease: false,

  expectedKitabCount: 50,

  actualKitabCount: 50,

  expectedHadithCount: 3956,

  validHadithCount: 3956,

  missingHadithCount: 0,

  invalidHadithCount: 0,

  missingHadithNumbers: [],

  invalidHadithRecords: [],

  canonicalSha256: sha(h),

  files: {
    "kitabs.json": files.kitabs,
    "hadiths.json": files.hadiths,
  },
};

// ========================================
// PREPARE EXISTING CODE CHANGES
// ========================================

const edits = new Map([[reg, json(cfg)]]);

function patch(f, a, b) {
  const s = edits.get(f) ?? read(f);

  assert.equal(s.split(a).length, 2, "Check anchor: " + f + " " + a);

  edits.set(
    f,
    s.replace(a, () => b),
  );
}

// Database build path

patch(build, old, next);

// Database builder collection allowlist

patch(builder, '"sunan_nasai",', '"sunan_nasai",\n  "jami_tirmidhi",');

// Snapshot adapter

patch(
  adapter,
  'source.id === "sunan_nasai")',
  'source.id === "sunan_nasai" || source.id === "jami_tirmidhi")',
);

// Grading authority allowlist

const start = '...(source.id === "sunan_nasai" ?';

patch(
  adapter,
  start,
  '...(source.id === "jami_tirmidhi" ? ["الإمام الترمذي", "الإمام البخاري", "الشيخ زبير علي زئي"] : source.id === "sunan_nasai" ?',
);

// ========================================
// HADITH UI INTEGRATION
// ========================================

for (const [f, key] of [
  [ui + "HadithKitabsScreen.tsx", "collectionId"],

  [ui + "HadithReaderScreen.tsx", "collection?.id"],

  [card, "hadith.editionId"],
]) {
  const suffix = f === card ? "_iub" : "";

  const a = key + ' === "sunan_nasai' + suffix + '"';

  const test = key + ' === "jami_tirmidhi' + suffix + '"';

  patch(f, a, a + " || " + test);

  const op = f === card ? "footerStatus = " : "return ";

  const label = op + '"دستیاب نہیں";';

  const matches = edits.get(f).split(a + " || " + test);

  assert.equal(matches.length, 2);

  assert(matches[1].slice(0, 220).includes(label), f);

  edits.set(
    f,
    matches[0] +
      a +
      " || " +
      test +
      matches[1].replace(label, op + test + ' ? "زیرِ تحقیق" : "دستیاب نہیں";'),
  );
}

// Urdu scholar names

const label = '"الإمام النسائي": "امام نسائی",';

patch(
  card,
  label,
  label +
    '\n        "الإمام الترمذي": "امام ترمذی",' +
    '\n        "الإمام البخاري": "امام بخاری",',
);

// Database connection

patch(conn, "const CONTENT_REVISION = 5;", "const CONTENT_REVISION = 6;");

patch(conn, old, next);

// ========================================
// PRE-FLIGHT VALIDATION
// ========================================

const originals = new Map([...edits.keys()].map((f) => [f, read(f)]));

for (const [f, input] of edits) {
  if (f.endsWith(".mjs")) {
    execFileSync(process.execPath, ["--input-type=module", "--check"], {
      input,
    });
  }
}

console.log("EXISTING CODE ANCHORS: PASS");

console.log("TOTAL KITABS: 50");
console.log("TOTAL HADITHS: 3956");
console.log("FAREWAI TRANSLATIONS: 3956");
console.log("PROPOSED GRADES: 3478");
console.log("PENDING GRADES: 478");
console.log("FILES TO UPDATE:", edits.size);

console.log("R6 CHECK PASS");

if (mode === "--check") {
  console.log("CHECK MODE ONLY");
  console.log("EXISTING FILES MODIFIED: NO");
  console.log("DATABASE CREATED: NO");

  process.exit(0);
}

// ========================================
// CREATE PROJECT BACKUP
// ========================================

const mkdir = (p) =>
  fs.mkdirSync(p, {
    recursive: true,
  });

mkdir(path.join(dir, "backups"));

const backup = fs.mkdtempSync(path.join(dir, "backups/app-before-r6-"));

console.log("BACKUP:", backup);

for (const [f, s] of originals) {
  const dest = path.join(backup, f);

  mkdir(path.dirname(dest));

  fs.copyFileSync(f, dest, fs.constants.COPYFILE_EXCL);

  assert.equal(read(dest), s);
}

console.log("PROJECT BACKUP: PASS");

// ========================================
// CREATE DEVELOPMENT SNAPSHOT
// ========================================

const snap = path.join(root, directory);

mkdir(snap);

for (const [name, b] of [
  ["kitabs.json", k],

  ["hadiths.json", h],

  ["verification-report.json", Buffer.from(json(report))],
]) {
  const f = path.join(snap, name);

  if (!fs.existsSync(f)) {
    fs.writeFileSync(f, b, {
      flag: "wx",
    });
  }

  assert(fs.readFileSync(f).equals(b));
}

console.log("SNAPSHOT:", snap);
console.log("DEVELOPMENT SNAPSHOT: PASS");

// ========================================
// ISOLATED DATABASE BUILD
// ========================================

const stage = fs.mkdtempSync(path.resolve(".tirmidhi-build-"));

const staged = path.join(stage, target);

const touched = [];

let published = false;

try {
  mkdir(path.dirname(staged));

  fs.cpSync("scripts", path.join(stage, "scripts"), { recursive: true });

  for (const f of [reg, adapter, builder, build]) {
    fs.writeFileSync(path.join(stage, f), edits.get(f));
  }

  console.log("STARTING R6 DATABASE BUILD");

  execFileSync(process.execPath, [build, "--development"], {
    cwd: stage,

    stdio: "inherit",

    env: {
      ...process.env,
      KITAB_SUNNAT_HADITH_ROOT: root,
    },
  });

  // ========================================
  // SQLITE VERIFICATION
  // ========================================

  const db = new DatabaseSync(staged, { readOnly: true });

  try {
    const result = db
      .prepare(
        `
      SELECT
        h.hadith_number AS n,
        h.grade,
        h.grade_by AS who,
        t.translation_source_id AS tr

      FROM hadith_records h

      JOIN hadith_translations t
        ON t.hadith_id = h.id

      WHERE h.edition_id = ?

      ORDER BY h.display_order
    `,
      )
      .all(edition);

    assert.equal(result.length, 3956);

    result.forEach(({ n, grade, who, tr }, i) => {
      assert.equal(Number(n), i + 1);

      assert.equal(grade, rows[i].grade);

      assert.equal(who, rows[i].gradeBy);

      assert.equal(tr, edition + "_" + fare);
    });

    const totals = {
      collections: 6,
      kitabs: 356,
      records: 34458,
      translations: 34458,
    };

    for (const [table, total] of Object.entries(totals)) {
      assert.equal(
        db.prepare("SELECT count(*) n FROM hadith_" + table).get().n,
        total,
      );
    }

    assert.equal(
      db.prepare("SELECT count(grade) n FROM hadith_records").get().n,
      18746,
    );

    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );

    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);

    console.log("TIRMIDHI GRADING: PASS");
    console.log("TRANSLATOR MAPPING: PASS");
    console.log("SQLITE INTEGRITY: PASS");
    console.log("FOREIGN KEY CHECK: PASS");
  } finally {
    db.close();
  }

  // Verify project files remain unchanged

  for (const [file, before] of originals) {
    assert.equal(read(file), before, "Changed during build: " + file);
  }

  // ========================================
  // DATABASE PUBLICATION
  // ========================================

  fs.copyFileSync(staged, target, fs.constants.COPYFILE_EXCL);

  published = true;

  assert.equal(sha(fs.readFileSync(staged)), sha(fs.readFileSync(target)));

  // Apply verified project changes

  for (const [f, s] of edits) {
    assert.equal(read(f), originals.get(f), "Changed: " + f);

    touched.push(f);

    fs.writeFileSync(f, s);

    assert.equal(read(f), s);

    console.log("[UPDATED]", f);
  }

  console.log("\n===== FINAL R6 SUMMARY =====");

  console.log("SCHEMA VERSION: 2");
  console.log("CONTENT REVISION: 6");
  console.log("TOTAL COLLECTIONS: 6");
  console.log("TOTAL KITABS: 356");
  console.log("TOTAL HADITHS: 34458");
  console.log("TOTAL TRANSLATIONS: 34458");
  console.log("TOTAL GRADED RECORDS: 18746");
  console.log("TIRMIDHI HADITHS: 3956");
  console.log("TIRMIDHI PROPOSED GRADES: 3478");
  console.log("TIRMIDHI PENDING GRADES: 478");
  console.log("FAREWAI TRANSLATIONS: 3956");

  console.log(
    "DATABASE SIZE MB:",
    (fs.statSync(target).size / 1000000).toFixed(2),
  );

  console.log("DATABASE SHA256:", sha(fs.readFileSync(target)));

  console.log("PUBLIC RELEASE APPROVED: NO");
  console.log("BACKUP:", backup);
  console.log("DATABASE:", target);

  console.log("R6 BUILD AND CONNECTION PATCH: PASS");
} catch (error) {
  console.error("\nR6 INTEGRATION FAILED");

  // Restore previously changed project files

  for (const f of touched.reverse()) {
    fs.copyFileSync(path.join(backup, f), f);
  }

  // Remove only the newly published R6 database

  if (published) {
    fs.unlinkSync(target);
  }

  console.error("BACKUP:", backup);

  throw error;
} finally {
  fs.rmSync(stage, {
    recursive: true,
    force: true,
  });
}
