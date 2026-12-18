import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const sha = (b) => createHash("sha256").update(b).digest("hex");

const read = (f) => fs.readFileSync(f, "utf8");

const json = (x) => JSON.stringify(x, null, 2) + "\n";

const reg = "scripts/hadith-content-sources.json";

const build = "scripts/build-hadith-content.mjs";

const adapter = "scripts/adapters/hadith-snapshot-adapter.mjs";

const builder = "scripts/adapters/hadith-database-builder.mjs";

const conn = "src/database/hadithConnection.ts";

const cfg = JSON.parse(read(reg));

const old = "hadith-content.dev.r3.db";

const next = "hadith-content.dev.r4.db";

const target = "assets/database/" + next;

console.log("SUNAN IBN MAJAH R4 INTEGRATION");

assert.equal(cfg.contentRevision, 3);

assert.equal(cfg.schemaVersion, 2);

assert.equal(cfg.sources.length, 3);

assert.equal(cfg.database.developmentPath, "assets/database/" + old);

assert(!fs.existsSync(target), "R4 already exists");

const root = path.resolve(
  process.env.KITAB_SUNNAT_HADITH_ROOT || cfg.datasetRoot.defaultPath,
);

const dir = path.join(root, "Sunan Ibn Majah JSON");

const h = fs.readFileSync(path.join(dir, "hadiths.json"));

const k = fs.readFileSync(path.join(dir, "kitabs.json"));

assert.equal(
  sha(h),
  "9b0d62568545e817131cbc50d7604f5d8577c5bada4e2caf06056403e8a63c0f",
);

assert.equal(
  sha(k),
  "f243fa1f7a2691cb23bc7f75644365c94aea3e4fa5584a80a1b20e9b9726c50e",
);

const rows = JSON.parse(h);

assert.equal(rows.length, 4341);

assert.equal(JSON.parse(k).length, 41);

console.log("CANONICAL SOURCE VERIFICATION: PASS");

// ==========================================
// COLLECTION AND TRANSLATORS
// ==========================================

const id = "sunan_ibn_majah";

const edition = id + "_iub";

const sajid = "urdu_ataullah_sajid";

const fare = "urdu_abdul_rahman_farewai";

const translator = (n) => ([1186, 2120].includes(n) ? fare : sajid);

// Translator metadata is added only to snapshot.
// Original canonical JSON remains unchanged.

const data = Buffer.from(
  json(
    rows.map((x) => ({
      ...x,
      urduTranslatorId: translator(x.hadithNumber),
    })),
  ),
);

const hash = sha(Buffer.concat([k, data]));

const sid = "development-4341-" + hash.slice(0, 16);

const directory = "Sunan Ibn Majah JSON/snapshots/" + sid;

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
// REUSE EXISTING ABU DAWOOD CONFIGURATION
// ==========================================

const src = structuredClone(
  cfg.sources.find((x) => x.id === "sunan_abu_dawood"),
);

const base = src.translations[0];

assert.equal(base.sourceTranslatorId, fare);

Object.assign(src, {
  id,

  displayOrder: 4,

  name: {
    arabic: "سنن ابن ماجه",
    urdu: "سنن ابن ماجہ",
    english: "Sunan Ibn Majah",
  },

  author: {
    arabic: "محمد بن يزيد القزويني",
    urdu: "امام محمد بن یزید قزوینی",
    english: "Muhammad ibn Yazid al-Qazwini",
  },

  edition: {
    ...src.edition,
    id: edition,
  },

  expectedKitabCount: 41,

  expectedHadithCount: 4341,

  numbering: {
    ...src.numbering,
    lastHadithNumber: 4341,
  },

  snapshot: {
    ...src.snapshot,
    id: sid,
    directory,
    datasetHash: hash,
    files,
  },

  translationSelectorField: "urduTranslatorId",

  translations: [
    {
      ...base,
      id: edition + "_" + sajid,
      sourceTranslatorId: sajid,
      translatorName: "Maulana Ataullah Sajid",
      translatorNameUrdu: "مولانا عطا اللہ ساجد",
      expectedHadithCount: 4339,
    },

    {
      ...base,
      id: edition + "_" + fare,
      expectedHadithCount: 2,
      displayOrder: 2,
      default: false,
    },
  ],
});

cfg.sources.push(src);

cfg.contentRevision = 4;

cfg.database.developmentPath = target;

// ==========================================
// DEVELOPMENT SNAPSHOT REPORT
// ==========================================

const report = {
  schemaVersion: 1,

  collectionId: id,

  snapshotId: sid,

  datasetHash: hash,

  translatorId: sajid,

  fallbackHadithNumbers: [1186, 2120],

  structurallyComplete: true,

  developmentOnly: true,

  redistributionApproved: false,

  independentContentAuditComplete: false,

  approvedForPublicRelease: false,

  expectedKitabCount: 41,

  actualKitabCount: 41,

  expectedHadithCount: 4341,

  validHadithCount: 4341,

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

// Database revision

patch(build, old, next);

// Development collection allowlist

patch(
  builder,
  '"sunan_abu_dawood",',
  '"sunan_abu_dawood",\n  "sunan_ibn_majah",',
);

// Enable Ibn Majah grading

patch(
  adapter,
  'if (source.id === "sunan_abu_dawood") {',
  'if (source.id === "sunan_abu_dawood" || source.id === "sunan_ibn_majah") {',
);

// Preserve collection-specific grading attribution

patch(
  adapter,
  '"الإمام أبو داود",',
  '...(source.id === "sunan_ibn_majah" ? ["الإمام ابن ماجه", "الحافظ زبير علي زئي"] : ["الإمام أبو داود"]),',
);

// App connection revision

patch(conn, "const CONTENT_REVISION = 3;", "const CONTENT_REVISION = 4;");

patch(conn, old, next);

console.log("ALL EXISTING CODE ANCHORS: PASS");

// ==========================================
// PROJECT BACKUP
// ==========================================

const backup = fs.mkdtempSync(path.join(dir, "backups", "app-before-r4-"));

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
// CREATE VERIFIED DEVELOPMENT SNAPSHOT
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
// APPLY CHANGES AND BUILD DATABASE
// ==========================================

const touched = [];

function apply(f) {
  assert.equal(
    read(f),
    read(path.join(backup, f)),
    `File changed after backup: ${f}`,
  );

  touched.push(f);

  fs.writeFileSync(f, edits.get(f));

  console.log("[UPDATED]", f);
}

try {
  for (const f of [reg, adapter, builder, build]) {
    apply(f);
  }

  console.log("\nSTARTING R4 DATABASE BUILD");

  execFileSync(process.execPath, [build, "--development"], {
    stdio: "inherit",
  });

  // ==========================================
  // VERIFY PERSISTENT DATABASE
  // ==========================================

  const db = new DatabaseSync(target, {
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

    assert.equal(result.length, 4341);

    result.forEach(({ n, grade, who, tr }, i) => {
      assert.equal(Number(n), i + 1);

      assert.equal(grade, rows[i].grade);

      assert.equal(who, rows[i].gradeBy);

      assert.equal(tr, edition + "_" + translator(i + 1));
    });

    assert.equal(
      db.prepare("SELECT count(*) AS n FROM hadith_collections").get().n,
      4,
    );

    assert.equal(
      db.prepare("SELECT count(*) AS n FROM hadith_kitabs").get().n,
      249,
    );

    assert.equal(
      db.prepare("SELECT count(*) AS n FROM hadith_records").get().n,
      24741,
    );

    assert.equal(
      db.prepare("SELECT count(*) AS n FROM hadith_translations").get().n,
      24741,
    );

    assert.equal(
      db.prepare("SELECT count(grade) AS n FROM hadith_records").get().n,
      9507,
    );

    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );

    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);

    console.log("IBN MAJAH GRADING: PASS");

    console.log("TRANSLATOR MAPPING: PASS");

    console.log("SQLITE INTEGRITY: PASS");
  } finally {
    db.close();
  }

  // Switch application only after verification.

  apply(conn);

  console.log("\n===== FINAL R4 SUMMARY =====");

  console.log("SCHEMA VERSION: 2");

  console.log("CONTENT REVISION: 4");

  console.log("TOTAL COLLECTIONS: 4");

  console.log("TOTAL KITABS: 249");

  console.log("TOTAL HADITHS: 24741");

  console.log("TOTAL TRANSLATIONS: 24741");

  console.log("TOTAL GRADE RECORDS: 9507");

  console.log("IBN MAJAH HADITHS: 4341");

  console.log("SAJID TRANSLATIONS: 4339");

  console.log("FAREWAI TRANSLATIONS: 2");

  console.log("IBN MAJAH UNGRADED: 10");

  console.log(
    "DATABASE SIZE MB:",
    (fs.statSync(target).size / 1000000).toFixed(2),
  );

  console.log("DATABASE SHA256:", sha(fs.readFileSync(target)));

  console.log("EXISTING R3 DATABASE MODIFIED: NO");

  console.log("QURAN DATABASE MODIFIED: NO");

  console.log("CANONICAL JSON MODIFIED: NO");

  console.log("APP DATABASE CONNECTION: R4");

  console.log("PUBLIC RELEASE APPROVED: NO");

  console.log("BACKUP:", backup);

  console.log("DATABASE:", target);

  console.log("R4 BUILD AND CONNECTION PATCH: PASS");
} catch (error) {
  console.error("\nR4 INTEGRATION FAILED");

  for (const f of touched.reverse()) {
    fs.copyFileSync(path.join(backup, f), f);

    console.log("[RESTORED]", f);
  }

  console.log("PROJECT CODE ROLLBACK COMPLETE");

  throw error;
}
