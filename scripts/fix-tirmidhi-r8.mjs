import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const mode = process.argv[2];

assert(["--check", "--apply"].includes(mode) && process.argv.length === 3);

const read = (f) => fs.readFileSync(f, "utf8");

const sha = (b) => createHash("sha256").update(b).digest("hex");

const json = (x) => JSON.stringify(x, null, 2) + "\n";

const reg = "scripts/hadith-content-sources.json";
const build = "scripts/build-hadith-content.mjs";
const conn = "src/database/hadithConnection.ts";
const card = "src/features/hadith/components/HadithCard.tsx";

const before = new Map([reg, build, conn, card].map((f) => [f, read(f)]));

const cfg = JSON.parse(before.get(reg));

const old = "hadith-content.dev.r7.db";
const next = "hadith-content.dev.r8.db";
const target = "assets/database/" + next;

console.log("\nJAMI TIRMIDHI R8 CORRECTION\n");

assert.equal(cfg.contentRevision, 7);
assert.equal(cfg.database.developmentOnly, true);
assert.equal(cfg.database.developmentPath, "assets/database/" + old);

assert.equal(
  sha(fs.readFileSync(cfg.database.developmentPath)),
  "de9e9ca5bb77a29e57b66435d4dca588cb40631f8aad8e98483a837b7493f0c7",
);

assert(!fs.existsSync(target), "R8 already exists");

console.log("R7 DATABASE SHA256: PASS");

const root = path.resolve(
  process.env.KITAB_SUNNAT_HADITH_ROOT || cfg.datasetRoot.defaultPath,
);

const dir = path.join(root, "Jami Tirmidhi JSON");

const src = cfg.sources.find((s) => s.id === "jami_tirmidhi");

const snap = src.snapshot;

const load = (name) => fs.readFileSync(path.join(root, snap.directory, name));

const k = load("kitabs.json");
const h = load("hadiths.json");

const report = JSON.parse(load("verification-report.json"));

assert.equal(
  sha(h),
  "2f7f4e2600ef1e13855f121c3ad79ecd8b67e3486f4e926bf682875f8a0f1de3",
);

assert.equal(sha(k), snap.files.kitabs.sha256);

console.log("R7 SNAPSHOT: PASS");

const rows = JSON.parse(h);
const log = [];

const T = "الإمام الترمذي";

const a = "أصح شيء في هذا الباب وأحسن";
const b = "أحسن شيء في هذا الباب وأصح";

assert.equal(rows.length, 3956);
assert.equal(rows[0].grade, a);
assert.equal(rows[0].gradeBy, T);

for (const [n, subject, grade] of [
  [3, "هذا الحديث", a],
  [8, "حديث أبي أيوب", b],
  [12, "حديث عائشة", b],
  [32, "حديث عبد الله بن زيد", a],
  [44, "حديث علي", b],
]) {
  const x = rows[n - 1];

  const proof = "قال أبو عيسى: " + subject + " " + grade;

  assert(
    x.hadithNumber === n && x.grade === null && x.gradeBy === null,
    "Unexpected existing grade " + n,
  );

  const arabic = x.arabicWithSanad.replace(
    /[\u064B-\u065F\u0670\u200B-\u200F]/gu,
    "",
  );

  assert(arabic.includes(proof), "Arabic evidence missing " + n);

  Object.assign(x, {
    grade,
    gradeBy: T,
  });

  log.push({ n, proof });
}

console.table(log);

const original = JSON.parse(h);

rows.forEach((x, i) => {
  const previous = original[i];

  assert.equal(x.hadithNumber, i + 1);
  assert.equal(x.kitabId, previous.kitabId);

  assert.equal(x.arabicWithSanad, previous.arabicWithSanad);

  assert.equal(x.urduWithoutSanad, previous.urduWithoutSanad);

  if (previous.grade !== null) {
    assert.equal(x.grade, previous.grade);
    assert.equal(x.gradeBy, previous.gradeBy);
  }
});

assert.equal(rows.filter((x) => x.grade === null).length, 416);

console.log("ARABIC PRESERVATION: PASS");
console.log("URDU PRESERVATION: PASS");
console.log("PREVIOUS GRADES: PASS");

const data = Buffer.from(json(rows));

const hash = sha(Buffer.concat([k, data]));

const sid = "development-3956-" + hash.slice(0, 16);

snap.id = sid;

snap.directory = "Jami Tirmidhi JSON/snapshots/" + sid;

snap.datasetHash = hash;

snap.files.hadiths = {
  name: "hadiths.json",
  bytes: data.length,
  sha256: sha(data),
};

Object.assign(report, {
  snapshotId: sid,
  datasetHash: hash,
  canonicalSha256: sha(data),
});

report.files["hadiths.json"] = snap.files.hadiths;

cfg.contentRevision = 8;
cfg.database.developmentPath = target;

function patch(s, a, b) {
  assert.equal(s.split(a).length, 2, "Code anchor missing or duplicated: " + a);

  return s.replace(a, b);
}

// Tirmidhi-only full judgment display.

const test = 'hadith.editionId === "jami_tirmidhi_iub"';

let ui = patch(
  before.get(card),
  'footerStatus = "تفصیلی حکم";',
  "footerStatus = " + test + ' ? grade : "تفصیلی حکم";',
);

// Allow long Tirmidhi judgments to wrap.

const gradeView = /style=\{styles\.footerRight\}(?=>\s*\{footerStatus\s*\?)/g;

assert.equal(
  (ui.match(gradeView) ?? []).length,
  1,
  "Hadith grade container mismatch",
);

ui = ui.replace(
  gradeView,
  `style={${test} ? [styles.footerRight, { flexShrink: 1, minWidth: 0 }] : styles.footerRight}`,
);

ui = patch(
  ui,
  "style={styles.gradeText}",
  `style={${test} ? [styles.gradeText, { flexShrink: 1, minWidth: 0 }] : styles.gradeText}`,
);

const edits = new Map([
  [card, ui],
  [reg, json(cfg)],

  [build, patch(before.get(build), old, next)],

  [
    conn,
    patch(
      patch(before.get(conn), old, next),
      "const CONTENT_REVISION = 7;",
      "const CONTENT_REVISION = 8;",
    ),
  ],
]);

console.log("UI CODE ANCHORS: PASS");
console.log("TIRMIDHI ONLY: YES");
console.log("NEW GRADES: 5");
console.log("PROPOSED GRADES: 3540");
console.log("PENDING GRADES: 416");
console.log("FILES TO UPDATE:", edits.size);
console.log("R8 CHECK PASS");

if (mode === "--check") {
  console.log("CHECK MODE ONLY");
  console.log("EXISTING FILES MODIFIED: NO");
  console.log("DATABASE CREATED: NO");
  process.exit(0);
}

const backup = fs.mkdtempSync(path.join(dir, "backups/app-before-r8-"));

console.log("BACKUP:", backup);

function save(f, b) {
  fs.mkdirSync(path.dirname(f), {
    recursive: true,
  });

  if (!fs.existsSync(f)) {
    fs.writeFileSync(f, b, {
      flag: "wx",
    });
  }

  assert.equal(sha(fs.readFileSync(f)), sha(b), f);
}

for (const [f, s] of before) {
  save(path.join(backup, f), s);
}

console.log("PROJECT BACKUP: PASS");

const dest = path.join(root, snap.directory);

save(path.join(dest, "kitabs.json"), k);
save(path.join(dest, "hadiths.json"), data);

save(path.join(dest, "verification-report.json"), json(report));

save(path.join(dir, "reports/r8-" + sid + ".json"), json(log));

console.log("UPDATED SNAPSHOT: PASS");

const stage = fs.mkdtempSync(path.resolve(".r8-build-"));

const staged = path.join(stage, target);
const touched = [];

let published = false;

try {
  fs.mkdirSync(path.dirname(staged), {
    recursive: true,
  });

  fs.cpSync("scripts", path.join(stage, "scripts"), { recursive: true });

  for (const f of [reg, build]) {
    fs.writeFileSync(path.join(stage, f), edits.get(f));
  }

  console.log("STARTING R8 DATABASE BUILD");

  execFileSync(process.execPath, [build, "--development"], {
    cwd: stage,
    stdio: "inherit",
    env: {
      ...process.env,
      KITAB_SUNNAT_HADITH_ROOT: root,
    },
  });

  const db = new DatabaseSync(staged, {
    readOnly: true,
  });

  try {
    const result = db
      .prepare(
        `
      SELECT
        hadith_number n,
        grade,
        grade_by who
      FROM hadith_records
      WHERE edition_id = ?
      ORDER BY display_order
    `,
      )
      .all(src.edition.id);

    assert.equal(result.length, 3956);

    result.forEach(({ n, grade, who }, i) => {
      assert.equal(Number(n), i + 1);
      assert.equal(grade, rows[i].grade);
      assert.equal(who, rows[i].gradeBy);
    });

    const total = db
      .prepare(
        `
      SELECT
        count(*) n,
        count(grade) g
      FROM hadith_records
    `,
      )
      .get();

    assert.equal(total.n, 34458);
    assert.equal(total.g, 18808);

    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );

    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);

    console.log("GRADING VERIFICATION: PASS");
    console.log("SQLITE INTEGRITY: PASS");
    console.log("FOREIGN KEY CHECK: PASS");
  } finally {
    db.close();
  }

  fs.copyFileSync(staged, target, fs.constants.COPYFILE_EXCL);

  published = true;

  assert.equal(sha(fs.readFileSync(target)), sha(fs.readFileSync(staged)));

  for (const [f, s] of edits) {
    assert.equal(read(f), before.get(f), "File changed during build: " + f);

    touched.push(f);

    fs.writeFileSync(f, s);

    assert.equal(read(f), s);

    console.log("[UPDATED]", f);
  }

  console.log("\n===== FINAL R8 SUMMARY =====");
  console.log("CONTENT REVISION: 8");
  console.log("TOTAL COLLECTIONS: 6");
  console.log("TOTAL HADITHS: 34458");
  console.log("TOTAL GRADED RECORDS: 18808");
  console.log("TIRMIDHI GRADES: 3540");
  console.log("TIRMIDHI PENDING: 416");
  console.log("FULL TIRMIDHI JUDGMENT: ENABLED");
  console.log("PUBLIC RELEASE APPROVED: NO");
  console.log("DATABASE:", target);

  console.log("DATABASE SHA256:", sha(fs.readFileSync(target)));

  console.log("R8 DEVELOPMENT PASS");
} catch (err) {
  for (const f of touched.reverse()) {
    fs.copyFileSync(path.join(backup, f), f);
  }

  if (published) {
    fs.unlinkSync(target);
  }

  console.log("PROJECT ROLLBACK EXECUTED");

  throw err;
} finally {
  fs.rmSync(stage, {
    recursive: true,
    force: true,
  });
}
