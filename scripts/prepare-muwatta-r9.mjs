import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = "D:/Hadith JSON/Muwatta Imam Malik Yahya JSON";

const mode = process.argv[2];

assert(["--check", "--apply"].includes(mode));

const sha = (data) => createHash("sha256").update(data).digest("hex");

const json = (data) => JSON.stringify(data, null, 2) + "\n";

const read = (file) => fs.readFileSync(file);

const registry = JSON.parse(
  read("scripts/hadith-content-sources.json").toString("utf8"),
);

assert.equal(registry.contentRevision, 8);

assert.equal(
  sha(read(registry.database.developmentPath)),
  "a3d76c772adbb14e2592da1a8f9f3e0b1671c295a6f0755368fe963f090eedf7",
);

console.log("R8 DATABASE: PASS");

const k = read(path.join(ROOT, "kitabs.json"));
const h = read(path.join(ROOT, "hadiths.json"));

const kitabs = JSON.parse(k.toString("utf8"));
const hadiths = JSON.parse(h.toString("utf8"));

assert.equal(kitabs.length, 46);
assert.equal(hadiths.length, 1852);

let next = 1;

for (const kitab of kitabs) {
  assert.equal(kitab.startHadithNumber, next);

  assert(kitab.endHadithNumber >= next);
  assert(kitab.kitabArabic?.trim());
  assert(kitab.kitabUrdu?.trim());

  next = kitab.endHadithNumber + 1;
}

assert.equal(next, 1853);

let arabic = 0;
let urdu = 0;
let grades = 0;
let parts = 0;

const missingUrdu = [];
const missingGrade = [];

const ids = new Set();

for (const [index, item] of hadiths.entries()) {
  const n = item.hadithNumber;

  assert.equal(n, index + 1);
  assert(!ids.has(n));

  ids.add(n);

  const kitab = kitabs.find(
    (x) => n >= x.startHadithNumber && n <= x.endHadithNumber,
  );

  assert.equal(item.kitabId, kitab.kitabId);

  if (n === 1179) {
    assert.equal(item.missing, true);
    assert.equal(item.status, "زیرِ تحقیق");
    assert.equal(item.arabicWithSanad, null);
    assert.equal(item.urduWithoutSanad, null);
    assert.equal(item.grade, null);

    continue;
  }

  assert(item.arabicWithSanad?.trim());

  arabic++;

  if (item.urduWithoutSanad?.trim()) {
    urdu++;
  } else {
    missingUrdu.push(n);
  }

  if (item.grade?.trim()) {
    grades++;
  } else {
    missingGrade.push(n);
  }

  const partIds = new Set();

  for (const part of item.parts ?? []) {
    assert(
      new RegExp(`^${n}B\\d*$`).test(part.partNumber),
      `Invalid part: ${part.partNumber}`,
    );

    assert(!partIds.has(part.partNumber));

    partIds.add(part.partNumber);

    assert(part.arabicWithSanad?.trim() || part.urduWithoutSanad?.trim());

    parts++;
  }
}

assert.equal(arabic, 1851);
assert.equal(urdu, 1848);
assert.equal(grades, 1843);
assert.equal(parts, 730);

assert.deepEqual(missingUrdu, [618, 740, 1387]);

assert.deepEqual(missingGrade, [703, 769, 925, 926, 1493, 1507, 1511, 1525]);

const hash = sha(Buffer.concat([k, h]));

const snapshotId = "development-1852-" + hash.slice(0, 16);

const destination = path.join(ROOT, "snapshots", snapshotId);

const report = {
  schemaVersion: 2,
  collectionId: "muwatta_malik_yahya",
  editionId: "muwatta_malik_yahya_iub",
  snapshotId,
  datasetHash: hash,

  totalKitabs: kitabs.length,
  totalHadiths: hadiths.length,

  availableHadiths: 1851,
  arabicRecords: arabic,
  urduRecords: urdu,
  gradedRecords: grades,
  additionalParts: parts,

  translator: "علامہ وحید الزماں",

  missingHadithNumbers: [1179],
  missingUrdu,
  missingGrade,

  originalNumberingPreserved: true,
  structurallyComplete: true,
  developmentOnly: true,

  independentContentAuditComplete: false,
  redistributionApproved: false,
  approvedForPublicRelease: false,

  files: {
    "kitabs.json": {
      name: "kitabs.json",
      bytes: k.length,
      sha256: sha(k),
    },

    "hadiths.json": {
      name: "hadiths.json",
      bytes: h.length,
      sha256: sha(h),
    },
  },
};

console.log("\nMUWATTA R9 SUMMARY");
console.log("KITABS:", kitabs.length);
console.log("RECORDS:", hadiths.length);
console.log("ARABIC:", arabic);
console.log("URDU:", urdu);
console.log("GRADES:", grades);
console.log("B PARTS:", parts);
console.log("DUPLICATES: 0");
console.log("1179: زیرِ تحقیق");
console.log("SNAPSHOT:", snapshotId);
console.log("DATASET HASH:", hash);

if (mode === "--check") {
  console.log("R9 SNAPSHOT CHECK PASS");
  console.log("FILES MODIFIED: NO");
} else {
  fs.mkdirSync(destination, {
    recursive: true,
  });

  function save(name, data) {
    const file = path.join(destination, name);

    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, data, {
        flag: "wx",
      });
    }

    assert.equal(sha(read(file)), sha(data));
  }

  save("kitabs.json", k);
  save("hadiths.json", h);
  save("verification-report.json", json(report));

  console.log("SNAPSHOT SAVED:", destination);
  console.log("R9 SNAPSHOT PASS");
}
