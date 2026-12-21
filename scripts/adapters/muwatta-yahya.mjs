import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  compressHadithText,
  decompressHadithText,
} from "./hadith-compression.mjs";

// MUWATTA IMAM MALIK — RIWAYAT YAHYA

const id = "muwatta_malik_yahya";
const editionId = id + "_iub";
const folder = "Muwatta Imam Malik Yahya JSON";

const hash = (b) => createHash("sha256").update(b).digest("hex");

const json = (b) => JSON.parse(b.toString("utf8").replace(/^\uFEFF/, ""));

const read = (dir, name) => fs.readFileSync(path.join(dir, name));

const provider = {
  sourceProvider: "Islamic Urdu Books",
  sourceUrl: "https://islamicurdubooks.com/",
};

const flags = {
  contentAuditComplete: false,
  redistributionApproved: false,
  approvedForPublicRelease: false,
};

// SOURCE REGISTRY

export function createMuwattaSource(root) {
  const dir = path.join(root, folder);

  const k = read(dir, "kitabs.json");
  const h = read(dir, "hadiths.json");

  const datasetHash = hash(Buffer.concat([k, h]));

  const sid = "development-1852-" + datasetHash.slice(0, 16);

  const directory = folder + "/snapshots/" + sid;

  const verificationReport = "verification-report.json";

  const report = read(path.join(root, directory), verificationReport);

  const file = (name, b) => ({
    name,
    bytes: b.length,
    sha256: hash(b),
  });

  return {
    id,
    enabled: true,
    developmentOnly: true,
    displayOrder: 7,
    format: "muwatta-yahya-v1",

    name: {
      arabic: "الموطأ برواية يحيى",
      urdu: "موطا امام مالک (روایت یحییٰ)",
      english: "Muwatta Imam Malik (Yahya)",
    },

    author: {
      arabic: "مالك بن أنس",
      urdu: "امام مالک بن انس",
      english: "Malik ibn Anas",
    },

    edition: {
      id: editionId,
      name: "Riwayat Yahya",
      ...provider,
      displayOrder: 1,
    },

    snapshot: {
      id: sid,
      directory,
      datasetHash,
      verificationReport,
      reportSchemaVersion: json(report).schemaVersion,
      reportHash: hash(report),

      files: {
        kitabs: file("kitabs.json", k),
        hadiths: file("hadiths.json", h),
      },
    },

    expectedKitabCount: 46,
    expectedHadithCount: 1852,

    numbering: {
      primarySystem: "source_original",
      profile: "continuous-integer",
      firstHadithNumber: 1,
      lastHadithNumber: 1852,
    },

    translations: [
      {
        id: editionId + "_urdu_wahid_uz_zaman",
        sourceTranslatorId: "urdu_wahid_uz_zaman",
        languageCode: "ur",
        translatorName: "Allama Wahid uz Zaman",
        translatorNameUrdu: "علامہ وحید الزماں",

        ...provider,

        recordField: "urduWithoutSanad",
        expectedHadithCount: 1848,
        displayOrder: 1,
        default: true,

        verification: {
          ...flags,
          attributionVerified: false,
        },
      },
    ],

    verification: {
      ...flags,
      structurallyComplete: true,
      editionVerified: false,
    },
  };
}

// SNAPSHOT LOADER

export function loadMuwattaSnapshot(source, root) {
  const s = source.snapshot;
  const dir = path.join(root, s.directory);

  const report = read(dir, s.verificationReport);

  assert.equal(hash(report), s.reportHash);

  const r = json(report);

  assert.equal(r.snapshotId, s.id);
  assert.equal(r.datasetHash, s.datasetHash);

  const get = (f) => {
    const b = read(dir, f.name);

    assert.equal(b.length, f.bytes);
    assert.equal(hash(b), f.sha256);

    return b;
  };

  const k = get(s.files.kitabs);
  const h = get(s.files.hadiths);

  assert.equal(hash(Buffer.concat([k, h])), s.datasetHash);

  // KITABS

  const kitabs = json(k).map((x, i) => ({
    ...x,

    id: editionId + ":kitab:" + x.kitabId,
    editionId,

    sourceKitabKey: String(x.kitabId),
    displayOrder: i + 1,
    kitabNumber: String(x.kitabNumber),

    startHadithNumber: String(x.startHadithNumber),
    endHadithNumber: String(x.endHadithNumber),
  }));

  const byId = new Map(kitabs.map((x) => [x.kitabId, x]));

  assert.equal(kitabs.length, 46);
  assert.equal(byId.size, 46);

  // HADITH RECORDS

  const records = json(h).map((x, i) => {
    const n = x.hadithNumber;
    const book = byId.get(x.kitabId);

    assert.equal(n, i + 1);

    assert(
      book &&
        n >= Number(book.startHadithNumber) &&
        n <= Number(book.endHadithNumber),
      "Invalid kitab mapping: " + n,
    );

    assert.equal(Boolean(x.missing), n === 1179);

    if (n === 1179) {
      assert.equal(x.status, "زیرِ تحقیق");

      assert.deepEqual(
        [x.arabicWithSanad, x.urduWithoutSanad, x.grade, x.gradeBy],
        [null, null, null, null],
      );
    } else {
      assert(x.arabicWithSanad?.trim(), "Missing Arabic: " + n);
    }

    return {
      ...x,

      id: editionId + ":hadith:" + n,
      editionId,
      kitabId: book.id,

      sourceRecordKey: String(n),
      hadithNumber: String(n),
      displayOrder: n,

      parts: x.parts ?? [],
      numberings: [],

      translations: x.urduWithoutSanad?.trim()
        ? [
            {
              translationSourceId: source.translations[0].id,

              translationText: x.urduWithoutSanad,
            },
          ]
        : [],
    };
  });

  // STATISTICS

  const statistics = {
    kitabs: kitabs.length,
    records: records.length,

    arabic: records.filter((x) => x.arabicWithSanad).length,

    urdu: records.filter((x) => x.translations.length).length,

    grades: records.filter((x) => x.grade?.trim()).length,

    parts: records.reduce((a, x) => a + x.parts.length, 0),
  };

  assert.deepEqual(statistics, {
    kitabs: 46,
    records: 1852,
    arabic: 1851,
    urdu: 1848,
    grades: 1843,
    parts: 730,
  });

  return {
    source,
    collectionId: id,
    editionId,
    kitabs,
    records,
    statistics,

    developmentOnly: true,
    structurallyComplete: true,
    independentContentAuditComplete: false,
    redistributionApproved: false,

    provenance: {
      snapshotId: s.id,
      datasetHash: s.datasetHash,

      verificationReport: r,
      verificationReportSha256: s.reportHash,

      kitabsSha256: hash(k),
      hadithsSha256: hash(h),
    },
  };
}

// STANDALONE CHECK

if (
  process.argv[2] === "--check" &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const cfg = json(read("scripts", "hadith-content-sources.json"));

  const root =
    process.env[cfg.datasetRoot.environmentVariable] ||
    cfg.datasetRoot.defaultPath;

  const data = loadMuwattaSnapshot(createMuwattaSource(root), root);

  for (const x of data.records) {
    for (const row of [x, ...x.parts]) {
      for (const t of [row.arabicWithSanad, row.urduWithoutSanad]) {
        if (t != null) {
          assert.equal(decompressHadithText(compressHadithText(t)), t);
        }
      }
    }
  }

  console.log("\nMUWATTA R9 ADAPTER\n");

  console.log("SNAPSHOT:", data.provenance.snapshotId);

  console.table(data.statistics);

  console.log("1179:", data.records[1178].status);

  console.log("COMPRESSION: PASS");
  console.log("EXISTING FILES MODIFIED: NO");
  console.log("MUWATTA ADAPTER PASS");
}
