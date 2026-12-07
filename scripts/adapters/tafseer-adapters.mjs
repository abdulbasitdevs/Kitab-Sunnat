import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function getHash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function isText(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    !value.includes("\uFFFD")
  );
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readJson(buffer) {
  return JSON.parse(
    new TextDecoder("utf-8", {
      fatal: true,
    }).decode(buffer),
  );
}

// --------------------------------------------------
// EXTRACT ORIGINAL FOOTNOTE REFERENCES
// --------------------------------------------------

function extractFootnoteReferences(text) {
  assert(isText(text), "Invalid translation text.");

  const pattern = /<sup\b[^>]*\bfoot_note="([^"]+)"[^>]*>([\s\S]*?)<\/sup>/gu;

  const references = [...text.matchAll(pattern)].map((match, index) => ({
    noteId: match[1],
    referenceLabel: match[2],
    position: index + 1,
  }));

  const totalMarkers = [...text.matchAll(/\bfoot_note\s*=/gu)].length;

  assert(
    references.length === totalMarkers,
    "Unsupported or malformed footnote reference.",
  );

  return references;
}

// --------------------------------------------------
// LOAD SUPPLEMENTARY NOTES
// --------------------------------------------------

function applySupplementaryNotes(dataset, source, metadata) {
  if (!source.supplementaryDatasetPath) {
    assert(
      !metadata.supplementaryDataset,
      "Supplementary dataset path is missing.",
    );

    return new Set();
  }

  const buffer = readFileSync(source.supplementaryDatasetPath);

  const actualHash = getHash(buffer);

  assert(
    actualHash === source.supplementarySha256 &&
      actualHash === metadata.supplementaryDataset?.sha256,
    "Supplementary dataset fingerprint mismatch.",
  );

  const supplementary = readJson(buffer);

  assert(
    supplementary.baseDataset === metadata.dataset.filename,
    "Supplementary base dataset mismatch.",
  );

  assert(
    isObject(supplementary.notes),
    "Invalid supplementary notes structure.",
  );

  const entries = Object.entries(supplementary.notes);

  assert(
    entries.length === metadata.supplementaryDataset.totalNotes,
    "Supplementary note count mismatch.",
  );

  const appliedNotes = new Set();

  for (const [noteId, note] of entries) {
    assert(
      isObject(note) &&
        isText(note.ayah) &&
        isText(note.text) &&
        isText(note.sourceUrl),
      `Invalid supplementary note: ${noteId}`,
    );

    assert(
      Object.hasOwn(dataset, note.ayah),
      `Unknown supplementary Ayah: ${note.ayah}`,
    );

    const record = dataset[note.ayah];

    const references = extractFootnoteReferences(record.t);

    assert(
      references.some((reference) => reference.noteId === noteId),
      `Supplementary reference not found: ${noteId}`,
    );

    const provenance = metadata.supplementaryDataset.notes.find(
      (item) => item.noteId === noteId,
    );

    assert(
      provenance &&
        provenance.ayah === note.ayah &&
        provenance.sourceUrl === note.sourceUrl &&
        String(provenance.originalReferenceNumber) ===
          String(note.referenceNumber),
      `Supplementary provenance mismatch: ${noteId}`,
    );

    // Never overwrite an existing original note.

    record.f = record.f ?? {};

    assert(isObject(record.f), `Invalid notes object: ${note.ayah}`);

    assert(
      !Object.hasOwn(record.f, noteId),
      `Supplementary note already exists: ${noteId}`,
    );

    // Apply supplementation in memory only.

    record.f[noteId] = note.text;

    appliedNotes.add(noteId);
  }

  return appliedNotes;
}

// --------------------------------------------------
// QUL TRANSLATION WITH FOOTNOTES ADAPTER
// --------------------------------------------------

function readQulFootnotesTafseer(buffer, source, metadata, originalAyahs) {
  const dataset = readJson(buffer);

  assert(isObject(dataset), "Invalid QUL Tafseer dataset structure.");

  const expectedKeys = new Set(
    originalAyahs.map((ayah) => `${ayah.surah_id}:${ayah.ayah_number}`),
  );

  const actualKeys = Object.keys(dataset);

  assert(
    actualKeys.length === originalAyahs.length,
    "Tafseer dataset Ayah count mismatch.",
  );

  for (const key of actualKeys) {
    assert(expectedKeys.has(key), `Unexpected Tafseer Ayah: ${key}`);
  }

  const supplementaryNotes = applySupplementaryNotes(dataset, source, metadata);

  const notes = new Map();

  const ayahLinks = [];

  let ayahsWithNotes = 0;

  // Preserve the verified original Quran order.

  for (const ayah of originalAyahs) {
    const key = `${ayah.surah_id}:${ayah.ayah_number}`;

    assert(Object.hasOwn(dataset, key), `Missing Tafseer Ayah: ${key}`);

    const record = dataset[key];

    assert(
      isObject(record) && isText(record.t),
      `Invalid Tafseer record: ${key}`,
    );

    const footnotes = record.f ?? {};

    assert(isObject(footnotes), `Invalid Tafseer notes structure: ${key}`);

    const references = extractFootnoteReferences(record.t);

    const referencedIds = new Set();

    if (references.length > 0) {
      ayahsWithNotes++;
    }

    for (const reference of references) {
      const { noteId, referenceLabel, position } = reference;

      assert(
        !referencedIds.has(noteId),
        `Duplicate reference: ${key}, ${noteId}`,
      );

      referencedIds.add(noteId);

      assert(
        Object.hasOwn(footnotes, noteId),
        `Missing Tafseer note: ${key}, ${noteId}`,
      );

      const text = footnotes[noteId];

      assert(isText(text), `Invalid Tafseer text: ${noteId}`);

      const existingNote = notes.get(noteId);

      if (existingNote) {
        assert(
          existingNote.text === text,
          `Conflicting Tafseer note ID: ${noteId}`,
        );
      } else {
        const supplementaryProvenance =
          metadata.supplementaryDataset?.notes?.find(
            (item) => item.noteId === noteId,
          );

        notes.set(noteId, {
          noteId,
          text,
          isSupplementary: supplementaryNotes.has(noteId),
          sourceUrl:
            supplementaryProvenance?.sourceUrl ?? metadata.source.resourceUrl,
        });
      }

      ayahLinks.push({
        ayahId: ayah.id,
        noteId,
        referenceLabel,
        position,
      });
    }

    // Reject notes without an original reference.

    for (const noteId of Object.keys(footnotes)) {
      assert(
        referencedIds.has(noteId),
        `Unreferenced Tafseer note: ${key}, ${noteId}`,
      );
    }
  }

  return {
    notes: [...notes.values()],
    ayahLinks,

    statistics: {
      totalAyahs: originalAyahs.length,
      totalNotes: notes.size,
      totalLinks: ayahLinks.length,
      ayahsWithNotes,
      ayahsWithoutNotes: originalAyahs.length - ayahsWithNotes,
      supplementaryNotes: supplementaryNotes.size,
    },
  };
}
// --------------------------------------------------
// KETABONLINE TAFSEER ADAPTER
// --------------------------------------------------

function readKetabOnlineTafseer(buffer, source, metadata, originalAyahs) {
  const dataset = readJson(buffer);

  assert(
    isObject(dataset) && Array.isArray(dataset.pages),
    "Invalid KetabOnline Tafseer dataset.",
  );

  assert(
    buffer.length === metadata.dataset.fileSizeBytes,
    "KetabOnline dataset file size mismatch.",
  );

  assert(
    dataset.pages.length === metadata.dataset.totalPages,
    "KetabOnline page count mismatch.",
  );

  const expectedKeys = new Set(
    originalAyahs.map((ayah) => `${ayah.surah_id}:${ayah.ayah_number}`),
  );

  const records = new Map();
  const pageIds = new Set();
  const bismillahSurahs = new Set();

  let nonemptyBismillahRecords = 0;
  let emptyBismillahRecords = 0;

  for (const page of dataset.pages) {
    assert(
      isObject(page) && isObject(page.quran),
      "Invalid KetabOnline page record.",
    );

    assert(
      page.id != null && String(page.id).trim().length > 0,
      "Missing KetabOnline page ID.",
    );

    const pageId = String(page.id);

    assert(!pageIds.has(pageId), `Duplicate KetabOnline page: ${pageId}`);

    pageIds.add(pageId);

    const surahId = Number(page.quran.sura_id);
    const fromAyah = Number(page.quran.from_aya_id);
    const toAyah = Number(page.quran.to_aya_id);

    assert(
      Number.isInteger(surahId) &&
        surahId >= 1 &&
        surahId <= 114 &&
        Number.isInteger(fromAyah) &&
        fromAyah >= 0 &&
        Number.isInteger(toAyah) &&
        fromAyah === toAyah,
      `Invalid Quran mapping: ${pageId}`,
    );

    const text = page.content ?? "";

    assert(
      typeof text === "string" && !text.includes("\uFFFD"),
      `Invalid Tafseer content: ${pageId}`,
    );

    // Preserve separate Bismillah records in the raw dataset.
    // Only Al-Fatiha's canonical Ayah 1 is imported normally.

    if (fromAyah === 0) {
      assert(
        surahId !== 1 && surahId !== 9 && !bismillahSurahs.has(surahId),
        `Invalid separate Bismillah: ${surahId}`,
      );

      bismillahSurahs.add(surahId);

      if (text.trim().length > 0) {
        nonemptyBismillahRecords++;
      } else {
        emptyBismillahRecords++;
      }

      continue;
    }

    const key = `${surahId}:${fromAyah}`;

    assert(expectedKeys.has(key), `Unexpected KetabOnline Ayah: ${key}`);

    assert(!records.has(key), `Duplicate KetabOnline Ayah: ${key}`);

    records.set(key, {
      pageId,
      text,
    });
  }

  assert(
    records.size === originalAyahs.length,
    "KetabOnline canonical Ayah count mismatch.",
  );

  assert(
    bismillahSurahs.size === metadata.dataset.totalSeparateBismillahRecords &&
      nonemptyBismillahRecords === metadata.dataset.nonemptyBismillahRecords &&
      emptyBismillahRecords === metadata.dataset.emptyBismillahRecords,
    "KetabOnline Bismillah statistics mismatch.",
  );

  const notes = [];
  const ayahLinks = [];

  let ayahsWithoutNotes = 0;

  // Preserve the verified canonical Quran order.

  for (const ayah of originalAyahs) {
    const key = `${ayah.surah_id}:${ayah.ayah_number}`;

    assert(records.has(key), `Missing KetabOnline Ayah: ${key}`);

    const record = records.get(key);

    // Never automatically attach another Ayah's Tafseer.

    if (record.text.trim().length === 0) {
      ayahsWithoutNotes++;
      continue;
    }

    const noteId = `ketabonline_${record.pageId}`;

    notes.push({
      noteId,
      text: record.text,
      isSupplementary: false,
      sourceUrl: metadata.source.resourceUrl,
    });

    ayahLinks.push({
      ayahId: ayah.id,
      noteId,
      referenceLabel: "1",
      position: 1,
    });
  }

  assert(
    notes.length === metadata.dataset.nonemptyAyahRecords &&
      ayahsWithoutNotes === metadata.dataset.emptyAyahRecords,
    "KetabOnline Tafseer coverage mismatch.",
  );

  assert(
    records.get("1:1")?.text.trim().length > 0,
    "Al-Fatiha Bismillah Tafseer is missing.",
  );

  console.log(
    `KetabOnline: ${bismillahSurahs.size} separate Bismillah records preserved in original dataset`,
  );

  return {
    notes,
    ayahLinks,

    statistics: {
      totalAyahs: originalAyahs.length,
      totalNotes: notes.length,
      totalLinks: ayahLinks.length,
      ayahsWithNotes: notes.length,
      ayahsWithoutNotes,
      supplementaryNotes: 0,
    },
  };
}
// --------------------------------------------------
// PERMANENT TAFSEER ADAPTER REGISTRY
// --------------------------------------------------

const TAFSEER_ADAPTERS = new Map([
  ["qul-translation-with-footnotes-json", readQulFootnotesTafseer],
  ["ketabonline-tafseer-json", readKetabOnlineTafseer],
]);

// --------------------------------------------------
// LOAD AND VALIDATE A TAFSEER SOURCE
// --------------------------------------------------

export function loadTafseerSource(source, originalAyahs) {
  console.log(`Loading Tafseer source: ${source.id}`);

  const buffer = readFileSync(source.datasetPath);

  const actualHash = getHash(buffer);

  assert(
    actualHash === source.sha256,
    `Tafseer fingerprint mismatch: ${source.id}`,
  );

  const metadata = readJson(readFileSync(source.metadataPath));

  assert(
    metadata.id === source.id &&
      metadata.language === source.language &&
      metadata.edition === source.edition &&
      metadata.contentType === "tafseer" &&
      metadata.dataset?.format === source.format,
    `Tafseer metadata mismatch: ${source.id}`,
  );

  assert(
    metadata.dataset?.sha256 === actualHash,
    `Tafseer metadata fingerprint mismatch: ${source.id}`,
  );

  assert(
    isText(metadata.book?.name) &&
      isText(metadata.author?.name) &&
      isText(metadata.source?.provider) &&
      isText(metadata.source?.resourceUrl),
    `Incomplete Tafseer metadata: ${source.id}`,
  );

  assert(
    metadata.licensing?.approvedForPublicRelease === false,
    `Review Tafseer release approval separately: ${source.id}`,
  );

  const adapter = TAFSEER_ADAPTERS.get(source.format);

  assert(
    typeof adapter === "function",
    `Unsupported Tafseer format: ${source.format}`,
  );

  const result = adapter(buffer, source, metadata, originalAyahs);

  assert(
    result.statistics.totalAyahs === source.expectedAyahs,
    `Unexpected Tafseer Ayah count: ${source.id}`,
  );

  assert(
    result.statistics.totalNotes === source.expectedNotes,
    `Unexpected Tafseer note count: ${source.id}`,
  );

  assert(
    result.statistics.totalLinks === source.expectedLinks,
    `Unexpected Tafseer link count: ${source.id}`,
  );

  assert(
    result.statistics.ayahsWithNotes === source.expectedAyahsWithNotes,
    `Unexpected Tafseer coverage: ${source.id}`,
  );

  assert(
    result.statistics.supplementaryNotes === source.expectedSupplementaryNotes,
    `Unexpected supplementary note count: ${source.id}`,
  );

  assert(
    getHash(readFileSync(source.datasetPath)) === actualHash,
    `Original Tafseer dataset changed: ${source.id}`,
  );

  if (source.supplementaryDatasetPath) {
    assert(
      getHash(readFileSync(source.supplementaryDatasetPath)) ===
        source.supplementarySha256,
      `Supplementary dataset changed: ${source.id}`,
    );
  }

  console.log(`✅ ${source.id}: fingerprint verified`);

  console.log(
    `✅ ${source.id}: ${result.statistics.totalNotes} Tafseer notes verified`,
  );

  console.log(
    `✅ ${source.id}: ${result.statistics.totalLinks} Ayah links verified`,
  );

  console.log(`✅ ${source.id}: original Tafseer text preserved`);

  return {
    id: source.id,
    metadata,
    actualHash,
    ...result,
  };
}
