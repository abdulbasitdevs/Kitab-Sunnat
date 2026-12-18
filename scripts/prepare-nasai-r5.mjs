import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// ==========================================
// HELPERS
// ==========================================

const sha = (b) => createHash("sha256").update(b).digest("hex");

const read = (f) => fs.readFileSync(f, "utf8");

const json = (x) => JSON.stringify(x, null, 2) + "\n";

// ==========================================
// PROJECT FILES
// ==========================================

const reg = "scripts/hadith-content-sources.json";

const build = "scripts/build-hadith-content.mjs";

const adapter = "scripts/adapters/hadith-snapshot-adapter.mjs";

const builder = "scripts/adapters/hadith-database-builder.mjs";

const conn = "src/database/hadithConnection.ts";

const cfg = JSON.parse(read(reg));

const old = "hadith-content.dev.r4.db";

const next = "hadith-content.dev.r5.db";

const target = "assets/database/" + next;

// ==========================================
// NASAI CONFIGURATION
// ==========================================

const id = "sunan_nasai";

const edition = id + "_iub";

const ameen = "urdu_muhammad_ameen";

const fare = "urdu_abdul_rahman_farewai";

const translator = (n) => (n === 3481 ? fare : ameen);

const root = path.resolve(
  process.env.KITAB_SUNNAT_HADITH_ROOT || cfg.datasetRoot.defaultPath,
);

const dir = path.join(root, "Sunan Nasai JSON");

console.log("SUNAN NASAI R5 INTEGRATION");

// ==========================================
// EXISTING DATABASE VALIDATION
// ==========================================

assert(
  process.argv.length === 3 && ["--check", "--apply"].includes(process.argv[2]),
  "Use --check or --apply",
);

assert.equal(cfg.contentRevision, 4);

assert.equal(cfg.schemaVersion, 2);

assert.equal(cfg.database.developmentOnly, true);

assert.equal(cfg.database.developmentPath, "assets/database/" + old);

assert.equal(cfg.sources.length, 4);

assert(!cfg.sources.some((x) => x.id === id));

assert(fs.existsSync(cfg.database.developmentPath));

assert(!fs.existsSync(target), "R5 already exists. Overwriting is disabled.");

console.log("EXISTING R4 CONFIGURATION: PASS");

// ==========================================
// CANONICAL JSON VERIFICATION
// ==========================================

const h = fs.readFileSync(path.join(dir, "hadiths.json"));

const k = fs.readFileSync(path.join(dir, "kitabs.json"));

assert.equal(
  sha(h),
  "44debb6dc62415e0cb1613b1052f433ee0f20f3f72a9d5b3b70435fc25793782",
);

assert.equal(
  sha(k),
  "c6b324d0180d4ae62e5320793de8ffe72c871035348fb4aa899ae00344dfe3b0",
);

const rows = JSON.parse(h);

const books = JSON.parse(k);

assert.equal(rows.length, 5761);

assert.equal(books.length, 57);

console.log("CANONICAL SHA256: PASS");

// ==========================================
// KITAB AND HADITH VALIDATION
// ==========================================

let pos = 1;

const counts = {};

for (const book of books) {
  assert.equal(book.startHadithNumber, pos);

  assert(book.endHadithNumber >= pos && book.endHadithNumber <= 5761);

  for (; pos <= book.endHadithNumber; pos++) {
    const r = rows[pos - 1];

    assert.equal(r.hadithNumber, pos);

    assert.equal(r.kitabId, book.kitabId, "Kitab mismatch at " + pos);

    assert(
      r.arabicWithSanad.trim() && r.urduWithoutSanad.trim() && r.grade.trim(),
    );

    counts[r.gradeBy] = (counts[r.gradeBy] || 0) + 1;
  }
}

assert.equal(pos, 5762);

assert.deepEqual(counts, {
  "الشيخ محمد ناصر الدين الألباني": 5676,
  "الشيخ زبير علي زئي": 77,
  "الإمام النسائي": 8,
});

console.table(counts);

console.log("KITAB MAPPING: PASS");
console.log("HADITH NUMBERING: PASS");
console.log("GRADING VERIFICATION: PASS");

// ==========================================
// TRANSLATOR MAPPING
// ==========================================

// Original canonical JSON remains unchanged.
// Translator metadata is added to snapshot only.

const data = Buffer.from(
  json(
    rows.map((x) => ({
      ...x,
      urduTranslatorId: translator(x.hadithNumber),
    })),
  ),
);

const hash = sha(Buffer.concat([k, data]));

const sid = "development-5761-" + hash.slice(0, 16);

const directory = "Sunan Nasai JSON/snapshots/" + sid;

const info = (name, b) => ({
  name,
  bytes: b.length,
  sha256: sha(b),
});

const files = {
  kitabs: info("kitabs.json", k),
  hadiths: info("hadiths.json", data),
};

// ==========================================
// REUSE IBN MAJAH CONFIGURATION
// ==========================================

const src = structuredClone(
  cfg.sources.find((x) => x.id === "sunan_ibn_majah"),
);

assert.equal(src.translations.length, 2);

assert.equal(src.translations[1].sourceTranslatorId, fare);

assert.equal(src.translationSelectorField, "urduTranslatorId");

Object.assign(src, {
  id,

  displayOrder: 5,

  name: {
    arabic: "سنن النسائي",
    urdu: "سنن نسائی",
    english: "Sunan Nasai",
  },

  author: {
    arabic: "أحمد بن شعيب النسائي",
    urdu: "امام احمد بن شعیب نسائی",
    english: "Ahmad ibn Shuayb al-Nasai",
  },

  expectedKitabCount: 57,

  expectedHadithCount: 5761,
});

src.edition.id = edition;

src.numbering.lastHadithNumber = 5761;

Object.assign(src.snapshot, {
  id: sid,
  directory,
  datasetHash: hash,
  files,
});

// ==========================================
// PRIMARY TRANSLATOR
// ==========================================

Object.assign(src.translations[0], {
  id: edition + "_" + ameen,

  sourceTranslatorId: ameen,

  translatorName: "Hafiz Muhammad Ameen",

  translatorNameUrdu: "حافظ محمد امین",

  expectedHadithCount: 5760,
});

// ==========================================
// ALTERNATIVE TRANSLATOR — HADITH 3481
// ==========================================

Object.assign(src.translations[1], {
  id: edition + "_" + fare,

  expectedHadithCount: 1,
});

cfg.sources.push(src);

cfg.contentRevision = 5;

cfg.database.developmentPath = target;

// ==========================================
// DEVELOPMENT SNAPSHOT REPORT
// ==========================================

const report = {
  schemaVersion: 1,

  collectionId: id,

  snapshotId: sid,

  datasetHash: hash,

  translatorId: ameen,

  fallbackHadithNumbers: [3481],

  structurallyComplete: true,

  developmentOnly: true,

  redistributionApproved: false,

  independentContentAuditComplete: false,

  approvedForPublicRelease: false,

  expectedKitabCount: 57,

  actualKitabCount: 57,

  expectedHadithCount: 5761,

  validHadithCount: 5761,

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

// ==========================================
// PREPARE EXISTING CODE CHANGES
// ==========================================

const edits = new Map([[reg, json(cfg)]]);

function patch(f, a, b) {
  const s = edits.get(f) ?? read(f);

  assert.equal(s.split(a).length, 2, "Unexpected code in " + f + " " + a);

  edits.set(
    f,
    s.replace(a, () => b),
  );
}

// ==========================================
// DATABASE BUILD REVISION
// ==========================================

patch(build, old, next);

// ==========================================
// DEVELOPMENT COLLECTION ALLOWLIST
// ==========================================

patch(builder, '"sunan_ibn_majah",', '"sunan_ibn_majah",\n  "sunan_nasai",');

// ==========================================
// NASAI GRADING SUPPORT
// ==========================================

const ui = "src/features/hadith/";

const card = ui + "components/HadithCard.tsx";

for (const [file, field, suffix] of [
  [adapter, "source.id", ""],

  [ui + "HadithKitabsScreen.tsx", "collectionId", ""],

  [ui + "HadithReaderScreen.tsx", "collection?.id", ""],

  [card, "hadith.editionId", "_iub"],
]) {
  const anchor = field + ' === "sunan_ibn_majah' + suffix + '"';

  const match =
    file === adapter
      ? 'if (source.id === "sunan_abu_dawood" || ' + anchor
      : anchor;

  patch(
    file,
    match,
    match + " || " + field + ' === "sunan_nasai' + suffix + '"',
  );
}

// ==========================================
// GRADING AUTHORITIES
// ==========================================

const gradeAnchor = '...(source.id === "sunan_ibn_majah" ?';

patch(
  adapter,
  gradeAnchor,
  '...(source.id === "sunan_nasai" ? ["الإمام النسائي", "الشيخ زبير علي زئي"] : source.id === "sunan_ibn_majah" ?',
);

// ==========================================
// URDU SCHOLAR DISPLAY NAMES
// ==========================================

const label = '"الإمام ابن ماجه": "امام ابن ماجہ",';

patch(
  card,
  label,
  label +
    '\n        "الإمام النسائي": "امام نسائی",' +
    '\n        "الشيخ زبير علي زئي": "شیخ زبیر علی زئی",',
);

// ==========================================
// APP DATABASE CONNECTION
// ==========================================

patch(conn, "const CONTENT_REVISION = 4;", "const CONTENT_REVISION = 5;");

patch(conn, old, next);

// ==========================================
// PRE-FLIGHT VALIDATION
// ==========================================

const originals = new Map([...edits.keys()].map((f) => [f, read(f)]));

assert.deepEqual(
  JSON.parse(originals.get(reg)).sources,
  cfg.sources.slice(0, 4),
);

for (const [file, code] of edits) {
  if (file.endsWith(".mjs")) {
    execFileSync(process.execPath, ["--input-type=module", "--check"], {
      input: code,
    });
  }
}

console.log("EXISTING CODE ANCHORS: PASS");

console.log("TOTAL KITABS: 57");

console.log("TOTAL HADITHS: 5761");

console.log("AMEEN TRANSLATIONS: 5760");

console.log("FAREWAI TRANSLATIONS: 1");

console.log("ALTERNATIVE HADITH: 3481");

console.log("FILES TO UPDATE:", edits.size);

console.log("R5 CHECK PASS");

// ==========================================
// STOP HERE IN CHECK MODE
// ==========================================

if (process.argv[2] === "--check") {
  console.log("CHECK MODE ONLY");
  console.log("EXISTING FILES MODIFIED: NO");
  console.log("DATABASE CREATED: NO");

  process.exit(0);
}

// ==========================================
// AUTOMATIC PROJECT BACKUP
// ==========================================

const backup = fs.mkdtempSync(path.join(dir, "backups", "app-before-r5-"));

for (const f of edits.keys()) {
  const dest = path.join(backup, f);

  fs.mkdirSync(path.dirname(dest), {
    recursive: true,
  });

  fs.copyFileSync(f, dest, fs.constants.COPYFILE_EXCL);
}

console.log("BACKUP:", backup);

console.log("PROJECT BACKUP: PASS");

// ==========================================
// CREATE DEVELOPMENT SNAPSHOT
// ==========================================

const snap = path.join(root, directory);

fs.mkdirSync(snap, {
  recursive: true,
});

for (const [name, b] of [
  ["kitabs.json", k],

  ["hadiths.json", data],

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

// ==========================================
// ISOLATED R5 DATABASE BUILD
// ==========================================

const stage = fs.mkdtempSync(path.resolve(".nasai-build-"));

const staged = path.join(stage, target);

const touched = [];

let published = false;

try {
  fs.mkdirSync(path.dirname(staged), {
    recursive: true,
  });

  fs.cpSync("scripts", path.join(stage, "scripts"), {
    recursive: true,
  });

  for (const file of [reg, adapter, builder, build]) {
    fs.writeFileSync(path.join(stage, file), edits.get(file));
  }

  console.log("STARTING R5 DATABASE BUILD");

  execFileSync(process.execPath, [build, "--development"], {
    cwd: stage,

    stdio: "inherit",

    env: {
      ...process.env,
      KITAB_SUNNAT_HADITH_ROOT: root,
    },
  });

  // ========================================
  // SQLITE DATABASE VERIFICATION
  // ========================================

  const db = new DatabaseSync(staged, {
    readOnly: true,
  });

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

    assert.equal(result.length, 5761);

    result.forEach(({ n, grade, who, tr }, i) => {
      assert.equal(Number(n), i + 1);

      assert.equal(grade, rows[i].grade);

      assert.equal(who, rows[i].gradeBy);

      assert.equal(tr, edition + "_" + translator(i + 1));
    });

    assert.equal(
      db.prepare("SELECT count(*) AS n FROM hadith_collections").get().n,
      5,
    );

    assert.equal(
      db.prepare("SELECT count(*) AS n FROM hadith_kitabs").get().n,
      306,
    );

    assert.equal(
      db.prepare("SELECT count(*) AS n FROM hadith_records").get().n,
      30502,
    );

    assert.equal(
      db.prepare("SELECT count(*) AS n FROM hadith_translations").get().n,
      30502,
    );

    assert.equal(
      db.prepare("SELECT count(grade) AS n FROM hadith_records").get().n,
      15268,
    );

    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );

    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);

    console.log("NASAI GRADING: PASS");

    console.log("TRANSLATOR MAPPING: PASS");

    console.log("SQLITE INTEGRITY: PASS");

    console.log("FOREIGN KEY CHECK: PASS");
  } finally {
    db.close();
  }

  // ========================================
  // VERIFY ORIGINAL FILES
  // ========================================

  for (const [file, before] of originals) {
    assert.equal(read(file), before, "Changed during build: " + file);
  }

  // ========================================
  // PUBLISH VERIFIED R5 DATABASE
  // ========================================

  fs.copyFileSync(staged, target, fs.constants.COPYFILE_EXCL);

  published = true;

  assert.equal(sha(fs.readFileSync(staged)), sha(fs.readFileSync(target)));

  // ========================================
  // APPLY VERIFIED PROJECT CHANGES
  // ========================================

  for (const [file, code] of edits) {
    assert.equal(read(file), originals.get(file), "Changed: " + file);

    touched.push(file);

    fs.writeFileSync(file, code);

    assert.equal(read(file), code);

    console.log("[UPDATED]", file);
  }

  // ========================================
  // FINAL SUMMARY
  // ========================================

  console.log("\n===== FINAL R5 SUMMARY =====");

  console.log("SCHEMA VERSION: 2");

  console.log("CONTENT REVISION: 5");

  console.log("TOTAL COLLECTIONS: 5");

  console.log("TOTAL KITABS: 306");

  console.log("TOTAL HADITHS: 30502");

  console.log("TOTAL TRANSLATIONS: 30502");

  console.log("TOTAL GRADED RECORDS: 15268");

  console.log("NASAI HADITHS: 5761");

  console.log("AMEEN TRANSLATIONS: 5760");

  console.log("FAREWAI TRANSLATIONS: 1");

  console.log(
    "DATABASE SIZE MB:",
    (fs.statSync(target).size / 1000000).toFixed(2),
  );

  console.log("DATABASE SHA256:", sha(fs.readFileSync(target)));

  console.log("PUBLIC RELEASE APPROVED: NO");

  console.log("BACKUP:", backup);

  console.log("DATABASE:", target);

  console.log("R5 BUILD AND CONNECTION PATCH: PASS");
} catch (error) {
  console.error("\nR5 INTEGRATION FAILED");

  // Restore modified project files.

  for (const file of touched.reverse()) {
    fs.copyFileSync(path.join(backup, file), file);

    console.log("[RESTORED]", file);
  }

  // Remove only the new database created
  // by this execution.

  if (published) {
    fs.unlinkSync(target);
  }

  console.error("BACKUP LOCATION:", backup);

  throw error;
} finally {
  // Remove temporary build directory.

  fs.rmSync(stage, {
    recursive: true,
    force: true,
  });
}
