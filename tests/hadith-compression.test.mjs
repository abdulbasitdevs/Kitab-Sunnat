import { inflateSync } from "fflate";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { deflateRawSync } from "node:zlib";

import {
  HADITH_COMPRESSION_CONFIG,
  compressHadithText,
  decompressHadithText,
  getHadithCompressionStatistics,
} from "../scripts/adapters/hadith-compression.mjs";

// =====================================================
// TEST FIXTURES
// =====================================================

const ARABIC_TEXT =
  "حَدَّثَنَا عَبْدُ اللَّهِ، قَالَ: سَمِعْتُ رَسُولَ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ.";

const URDU_TEXT =
  "حضرت عبداللہ رضی اللہ عنہ سے روایت ہے کہ انہوں نے رسول اللہ صلی اللہ علیہ وسلم سے سنا۔";

function calculateHash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

// =====================================================
// TEST 01 — COMPRESSION CONFIGURATION
// =====================================================

test("Hadith compression configuration is correct", () => {
  assert.deepEqual(HADITH_COMPRESSION_CONFIG, {
    format: "blob",
    algorithm: "deflate-raw",
    version: 1,
    level: 9,
    encoding: "utf-8",
  });

  assert.equal(Object.isFrozen(HADITH_COMPRESSION_CONFIG), true);
});

// =====================================================
// TEST 02 — ARABIC LOSSLESS ROUND TRIP
// =====================================================

test("Arabic text and Aeraab remain unchanged", () => {
  const result = compressHadithText(ARABIC_TEXT);

  const restored = decompressHadithText(result);

  assert.equal(restored, ARABIC_TEXT);

  assert.deepEqual(
    Buffer.from(restored, "utf8"),
    Buffer.from(ARABIC_TEXT, "utf8"),
  );
});

// =====================================================
// TEST 03 — URDU LOSSLESS ROUND TRIP
// =====================================================

test("Urdu text remains unchanged", () => {
  const result = compressHadithText(URDU_TEXT);

  assert.equal(decompressHadithText(result), URDU_TEXT);
});

// =====================================================
// TEST 04 — WHITESPACE AND LINE BREAKS
// =====================================================

test("Whitespace and line breaks are preserved exactly", () => {
  const original = `  ${ARABIC_TEXT}\n\n${URDU_TEXT}\r\n\t  `;

  const result = compressHadithText(original);

  assert.equal(decompressHadithText(result), original);
});

// =====================================================
// TEST 05 — BRACKETS AND NUMERIC REFERENCES
// =====================================================

test("Quranic references and brackets remain unchanged", () => {
  const original =
    "إِنَّمَا أَنْتَ مُذَكِّرٌ {21} " +
    "لَسْتَ عَلَيْهِمْ بِمُسَيْطِرٍ {22} " +
    "[سورة الغاشية: 21-22]";

  const result = compressHadithText(original);

  assert.equal(decompressHadithText(result), original);
});

// =====================================================
// TEST 06 — BOM PRESERVATION
// =====================================================

test("Original UTF-8 BOM character is preserved", () => {
  const original = "\uFEFF" + ARABIC_TEXT;

  const result = compressHadithText(original);

  const restored = decompressHadithText(result);

  assert.equal(restored, original);

  assert.equal(restored.charCodeAt(0), 0xfeff);
});

// =====================================================
// TEST 07 — UNICODE NORMALIZATION PROTECTION
// =====================================================

test("Compression does not normalize Unicode", () => {
  const original = "\u0627\u0654" + " \u0623 " + ARABIC_TEXT;

  const result = compressHadithText(original);

  const restored = decompressHadithText(result);

  assert.equal(restored, original);

  assert.deepEqual(
    Buffer.from(restored, "utf8"),
    Buffer.from(original, "utf8"),
  );
});

// =====================================================
// TEST 08 — SHA256 AND UTF-8 BYTE LENGTH
// =====================================================

test("Stored SHA256 and UTF-8 byte length are correct", () => {
  const original = Buffer.from(ARABIC_TEXT, "utf8");

  const result = compressHadithText(ARABIC_TEXT);

  assert.equal(result.utf8Bytes, original.length);

  assert.equal(result.sha256, calculateHash(original));

  assert.equal(Buffer.isBuffer(result.blob), true);
});

// =====================================================
// TEST 09 — FFLATE RUNTIME COMPATIBILITY
// =====================================================

test("Node raw DEFLATE is compatible with fflate", () => {
  const samples = [ARABIC_TEXT, URDU_TEXT, "\uFEFF" + ARABIC_TEXT];

  for (const original of samples) {
    const result = compressHadithText(original);

    const restored = inflateSync(result.blob);

    assert.deepEqual(Buffer.from(restored), Buffer.from(original, "utf8"));
  }
});

// =====================================================
// TEST 10 — SQLITE UINT8ARRAY COMPATIBILITY
// =====================================================

test("Decompression accepts Uint8Array BLOB data", () => {
  const result = compressHadithText(ARABIC_TEXT);

  const sqliteStyleBlob = new Uint8Array(result.blob);

  assert.equal(
    decompressHadithText({
      ...result,
      blob: sqliteStyleBlob,
    }),
    ARABIC_TEXT,
  );
});

// =====================================================
// TEST 11 — EMPTY AND INVALID INPUT
// =====================================================

test("Empty and invalid text inputs are rejected", () => {
  const invalidInputs = ["", "   ", "\n\t", null, undefined, 123, {}, []];

  for (const input of invalidInputs) {
    assert.throws(() => {
      compressHadithText(input);
    });
  }
});

// =====================================================
// TEST 12 — INVALID UNICODE PROTECTION
// =====================================================

test("Malformed Unicode and unwanted characters are rejected", () => {
  const invalidTexts = [
    "Arabic\uD800",
    "Urdu\uDC00",
    "Text\uFFFD",
    "Text\u0000",
  ];

  for (const text of invalidTexts) {
    assert.throws(() => {
      compressHadithText(text);
    });
  }
});

// =====================================================
// TEST 13 — CORRUPTED COMPRESSED BLOB
// =====================================================

test("Corrupted compressed BLOB is rejected", () => {
  const result = compressHadithText(ARABIC_TEXT);

  const corrupted = Buffer.from([0xff, 0xff, 0xff, 0xff]);

  assert.throws(() => {
    decompressHadithText({
      ...result,
      blob: corrupted,
    });
  });
});

// =====================================================
// TEST 14 — TRUNCATED BLOB
// =====================================================

test("Truncated compressed BLOB is rejected", () => {
  const result = compressHadithText(ARABIC_TEXT);

  const truncated = result.blob.subarray(0, Math.floor(result.blob.length / 2));

  assert.throws(() => {
    decompressHadithText({
      ...result,
      blob: truncated,
    });
  });
});

// =====================================================
// TEST 15 — INCORRECT SHA256
// =====================================================

test("Incorrect SHA256 fingerprint is rejected", () => {
  const result = compressHadithText(ARABIC_TEXT);

  assert.throws(() => {
    decompressHadithText({
      ...result,
      sha256: "0".repeat(64),
    });
  }, /SHA256 mismatch/u);
});

// =====================================================
// TEST 16 — INCORRECT UTF-8 BYTE LENGTH
// =====================================================

test("Incorrect original byte length is rejected", () => {
  const result = compressHadithText(ARABIC_TEXT);

  assert.throws(() => {
    decompressHadithText({
      ...result,
      utf8Bytes: result.utf8Bytes + 1,
    });
  });

  assert.throws(() => {
    decompressHadithText({
      ...result,
      utf8Bytes: result.utf8Bytes - 1,
    });
  });
});

// =====================================================
// TEST 17 — INVALID UTF-8 AFTER DECOMPRESSION
// =====================================================

test("Invalid UTF-8 byte sequences are rejected", () => {
  const invalidUtf8 = Buffer.from([0xc3, 0x28]);

  const blob = deflateRawSync(invalidUtf8, { level: 9 });

  assert.throws(() => {
    decompressHadithText({
      blob,
      utf8Bytes: invalidUtf8.length,
      sha256: calculateHash(invalidUtf8),
    });
  });
});

// =====================================================
// TEST 18 — INVALID BLOB METADATA
// =====================================================

test("Invalid BLOB metadata is rejected", () => {
  const result = compressHadithText(URDU_TEXT);

  const invalidRecords = [
    { ...result, blob: null },
    { ...result, blob: Buffer.alloc(0) },
    { ...result, blob: "invalid" },
    { ...result, utf8Bytes: 0 },
    { ...result, utf8Bytes: -1 },
    { ...result, utf8Bytes: 1.5 },
    { ...result, sha256: "invalid" },
  ];

  for (const record of invalidRecords) {
    assert.throws(() => {
      decompressHadithText(record);
    });
  }
});

// =====================================================
// TEST 19 — COMPRESSION STATISTICS
// =====================================================

test("Compression statistics are calculated correctly", () => {
  const original = `${ARABIC_TEXT}\n${URDU_TEXT}\n`.repeat(30);

  const result = compressHadithText(original);

  const statistics = getHadithCompressionStatistics(result);

  assert.equal(statistics.originalBytes, result.utf8Bytes);

  assert.equal(statistics.compressedBytes, result.blob.length);

  assert.equal(statistics.savedBytes, result.utf8Bytes - result.blob.length);

  const expectedReduction = Number(
    ((statistics.savedBytes / statistics.originalBytes) * 100).toFixed(2),
  );

  assert.equal(statistics.reductionPercent, expectedReduction);

  assert.ok(statistics.compressedBytes < statistics.originalBytes);
});

// =====================================================
// TEST 20 — SMALL TEXT COMPRESSION OVERHEAD
// =====================================================

test("Small text supports compression overhead", () => {
  const original = "ا";

  const result = compressHadithText(original);

  const statistics = getHadithCompressionStatistics(result);

  assert.equal(decompressHadithText(result), original);

  assert.equal(
    statistics.savedBytes,
    statistics.originalBytes - statistics.compressedBytes,
  );

  assert.ok(statistics.compressedBytes > statistics.originalBytes);

  assert.ok(statistics.reductionPercent < 0);
});
