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

const before = new Map([reg, build, conn].map((f) => [f, read(f)]));

const cfg = JSON.parse(before.get(reg));

const old = "hadith-content.dev.r6.db";

const next = "hadith-content.dev.r7.db";

const target = "assets/database/" + next;

console.log("\nJAMI TIRMIDHI R7 GRADING UPDATE");

// Existing database verification

assert.equal(cfg.contentRevision, 6);

assert.equal(cfg.database.developmentOnly, true);

assert.equal(cfg.database.developmentPath, "assets/database/" + old);

assert.equal(
  sha(fs.readFileSync(cfg.database.developmentPath)),
  "6c39840f94f66d3b1e71889fdbc6ceea7b58a9c96b28b1227d1d448e395ecb51",
);

assert(!fs.existsSync(target), "R7 already exists");

console.log("R6 DATABASE SHA256: PASS");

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

const evidence = fs.readFileSync(
  path.join(dir, "reports/tirmidhi-development-72d12fb60142.json"),
);

assert.equal(
  sha(evidence),
  "72d12fb60142300eaf471f82b7b74bc0268d1f8c410766653f30759cb9be872e",
);

assert.equal(
  sha(h),
  "092215ad785e8abac0b2bd6bc9762e7b1df443ba7c6ba0a9b3ed6e3832f29c08",
);

assert.equal(sha(k), snap.files.kitabs.sha256);

console.log("R6 SNAPSHOT: PASS");
console.log("GRADING EVIDENCE: PASS");

const held = new Map(JSON.parse(evidence).held.map((x) => [x.n, x]));

const rows = JSON.parse(h);

const original = structuredClone(rows);

const log = [];

const T = "الإمام الترمذي";

const B = "الإمام البخاري";

const A = "الشيخ محمد ناصر الدين الألباني";

const Z = "الشيخ زبير علي زئي";

// Grading evidence verification

const add = (ids, g, b = T) => {
  for (const n of ids) {
    const x = rows[n - 1];

    const w = held.get(n);

    assert(
      w && x.hadithNumber === n && x.grade === null && x.gradeBy === null,
      String(n),
    );

    const lines = b === A ? w.albani : b === Z ? w.zubair : [w.ar];

    const proof = lines.find((s) =>
      b === A || b === Z ? s.startsWith(g) : s.includes(g),
    );

    assert(proof, "Evidence " + n);

    if (b === B) {
      assert(w.ur.includes("بخاری"));
    }

    if (b === Z) {
      assert(w.albani.every((s) => /^[*\s]*$/.test(s)));
    }

    x.grade = g;

    x.gradeBy = b;

    log.push({
      n,
      grade: g,
      by: b,
      proof,
    });
  }
};

// ========================================
// IMAM TIRMIDHI
// ========================================

add([1, 5], "أصح شيء في هذا الباب وأحسن");

add([42, 120], "أحسن شيء في هذا الباب وأصح");

add([16, 256, 280, 436, 438, 704, 1043, 1176, 1431, 1741, 2761], "حسن صحيح");

add([22], "كلاهما عندي صحيح");

add([53], "ليس بالقائم");

add([196], "إسناد مجهول");

add([347], "إسناده ليس بذاك القوي");

add([382], "إسناده ليس بذاك");

add(
  [431],
  "غريب، من حديث ابن مسعود، لا نعرفه إلا من حديث عبد الملك بن معدان، عن عاصم",
);

add([646], "غريب من هذا الوجه");

add([921], "صحيح حسن غريب");

add([1143], "ليس بإسناده بأس ولكن لا نعرف وجه هذا الحديث");

add([1181], "حسن صحيح وهو أحسن شيء روي في هذا الباب");

add([1360], "غير محفوظ");

add([1417, 1634], "حسن");

add([1596], "حسن غريب صحيح، لا نعرفه إلا من حديث أبي الزبير");

add([2802], "إسناده ليس بذاك القائم");

// ========================================
// IMAM BUKHARI
// ========================================

add([151], "حديث محمد بن فضيل خطأ", B);

// ========================================
// SHEIKH ALBANI
// ========================================

add([10, 194], "ضعيف الإسناد", A);

add([188, 1929], "ضعيف جدا", A);

add([282, 723, 1389, 1917], "ضعيف", A);

add([113, 305, 469, 872, 954, 1444, 1449, 1982, 3088, 3595], "صحيح", A);

add([2768], "حسن صحيح", A);

// ========================================
// SHEIKH ZUBAIR ALI ZAI
// ========================================

add([162, 890, 2766], "صحيح", Z);

add([588, 1873], "حسن", Z);

add([454, 1709], "إسناده ضعيف", Z);

// ========================================
// DATA PRESERVATION
// ========================================

assert.equal(rows.length, 3956);

assert.equal(log.length, 57);

assert.equal(rows.filter((x) => x.grade === null).length, 421);

for (let i = 0; i < rows.length; i++) {
  const x = rows[i];

  const previous = original[i];

  assert.equal(x.hadithNumber, i + 1);

  assert.equal(x.kitabId, previous.kitabId);

  assert.equal(x.arabicWithSanad, previous.arabicWithSanad);

  assert.equal(x.urduWithoutSanad, previous.urduWithoutSanad);

  if (previous.grade) {
    assert.deepEqual(x, previous);
  }
}

const data = Buffer.from(json(rows));

assert.equal(
  sha(data),
  "2f7f4e2600ef1e13855f121c3ad79ecd8b67e3486f4e926bf682875f8a0f1de3",
);

console.log("ARABIC PRESERVATION: PASS");
console.log("URDU PRESERVATION: PASS");
console.log("PREVIOUS GRADES: PASS");
console.log("UPDATED JSON SHA256: PASS");

// ========================================
// NEW SNAPSHOT
// ========================================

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

cfg.contentRevision = 7;

cfg.database.developmentPath = target;

// ========================================
// PROJECT CHANGES
// ========================================

function patch(s, a, b) {
  assert.equal(s.split(a).length, 2, a);

  return s.replace(a, b);
}

const edits = new Map([
  [reg, json(cfg)],

  [build, patch(before.get(build), old, next)],

  [
    conn,
    patch(
      patch(before.get(conn), old, next),
      "const CONTENT_REVISION = 6;",
      "const CONTENT_REVISION = 7;",
    ),
  ],
]);

console.log("\n===== NEW GRADES =====");

console.table(
  log.reduce((o, x) => {
    o[x.by] = (o[x.by] || 0) + 1;

    return o;
  }, {}),
);

console.log("NEW GRADES: 57");
console.log("PROPOSED GRADES: 3535");
console.log("PENDING GRADES: 421");
console.log("FILES TO UPDATE: 3");
console.log("R7 CHECK PASS");

if (mode === "--check") {
  console.log("CHECK MODE ONLY");
  console.log("EXISTING FILES MODIFIED: NO");
  console.log("DATABASE CREATED: NO");

  process.exit(0);
}

// ========================================
// BACKUP
// ========================================

const backup = fs.mkdtempSync(path.join(dir, "backups/app-before-r7-"));

console.log("BACKUP:", backup);

function save(f, b) {
  fs.mkdirSync(path.dirname(f), { recursive: true });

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

// ========================================
// SAVE UPDATED SNAPSHOT
// ========================================

const dest = path.join(root, snap.directory);

save(path.join(dest, "kitabs.json"), k);

save(path.join(dest, "hadiths.json"), data);

save(path.join(dest, "verification-report.json"), json(report));

save(path.join(dir, "reports/r7-" + sid + ".json"), json(log));

console.log("SNAPSHOT:", dest);
console.log("UPDATED SNAPSHOT: PASS");

// ========================================
// ISOLATED R7 DATABASE BUILD
// ========================================

const stage = fs.mkdtempSync(path.resolve(".r7-build-"));

const staged = path.join(stage, target);

const touched = [];

let published = false;

try {
  fs.mkdirSync(path.dirname(staged), { recursive: true });

  fs.cpSync("scripts", path.join(stage, "scripts"), { recursive: true });

  for (const f of [reg, build]) {
    fs.writeFileSync(path.join(stage, f), edits.get(f));
  }

  console.log("STARTING R7 DATABASE BUILD");

  execFileSync(process.execPath, [build, "--development"], {
    cwd: stage,
    stdio: "inherit",

    env: {
      ...process.env,
      KITAB_SUNNAT_HADITH_ROOT: root,
    },
  });

  // SQLite verification

  const db = new DatabaseSync(staged, { readOnly: true });

  try {
    const result = db
      .prepare(
        `
      SELECT
        hadith_number AS n,
        grade,
        grade_by AS who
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
        count(*) AS n,
        count(grade) AS g
      FROM hadith_records
    `,
      )
      .get();

    assert.equal(total.n, 34458);
    assert.equal(total.g, 18803);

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

  // Publish database

  fs.copyFileSync(staged, target, fs.constants.COPYFILE_EXCL);

  published = true;

  assert.equal(sha(fs.readFileSync(target)), sha(fs.readFileSync(staged)));

  // Apply project changes

  for (const [f, s] of edits) {
    assert.equal(read(f), before.get(f), "Changed: " + f);

    touched.push(f);

    fs.writeFileSync(f, s);

    assert.equal(read(f), s);

    console.log("[UPDATED]", f);
  }

  console.log("\n===== FINAL R7 SUMMARY =====");

  console.log("CONTENT REVISION: 7");
  console.log("TOTAL COLLECTIONS: 6");
  console.log("TOTAL KITABS: 356");
  console.log("TOTAL HADITHS: 34458");
  console.log("TOTAL GRADED RECORDS: 18803");
  console.log("TIRMIDHI GRADES: 3535");
  console.log("TIRMIDHI PENDING: 421");
  console.log("PUBLIC RELEASE APPROVED: NO");

  console.log(
    "DATABASE SIZE MB:",
    (fs.statSync(target).size / 1000000).toFixed(2),
  );

  console.log("DATABASE SHA256:", sha(fs.readFileSync(target)));

  console.log("DATABASE:", target);
  console.log("R7 DEVELOPMENT PASS");
} catch (err) {
  // Restore project files

  for (const f of touched.reverse()) {
    fs.copyFileSync(path.join(backup, f), f);
  }

  if (published) {
    fs.unlinkSync(target);
  }

  console.error("R7 FAILED");
  console.error("BACKUP:", backup);

  throw err;
} finally {
  fs.rmSync(stage, {
    recursive: true,
    force: true,
  });
}
