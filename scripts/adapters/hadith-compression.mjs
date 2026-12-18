import { createHash } from "node:crypto";

import { deflateRawSync, inflateRawSync } from "node:zlib";

// =====================================================
// PERMANENT COMPRESSION CONFIGURATION
// =====================================================

export const HADITH_COMPRESSION_CONFIG = Object.freeze({
  format: "blob",
  algorithm: "deflate-raw",
  version: 1,
  level: 9,
  encoding: "utf-8",
});

// =====================================================
// VALIDATION HELPERS
// =====================================================

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function validateText(text) {
  assert(typeof text === "string", "Hadith content must be a string.");

  assert(text.trim().length > 0, "Hadith content must not be empty.");

  assert(text.isWellFormed(), "Hadith content contains malformed Unicode.");

  assert(
    !text.includes("\uFFFD"),
    "Hadith content contains a replacement character.",
  );

  assert(!text.includes("\u0000"), "Hadith content contains a null character.");
}

function validateSha256(value) {
  assert(
    typeof value === "string" && /^[a-f0-9]{64}$/u.test(value),
    "Invalid Hadith SHA256 fingerprint.",
  );
}

function validateUtf8Bytes(value) {
  assert(
    Number.isSafeInteger(value) && value > 0,
    "Invalid Hadith UTF-8 byte length.",
  );
}

function validateBlob(blob) {
  assert(
    blob instanceof Uint8Array && blob.byteLength > 0,
    "Invalid compressed Hadith BLOB.",
  );
}

// =====================================================
// SHA256 FINGERPRINT
// =====================================================

function calculateSha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

// =====================================================
// LOSSLESS UTF-8 DECODING
// =====================================================

function decodeUtf8(buffer) {
  return new TextDecoder("utf-8", {
    fatal: true,

    // Preserve a BOM if it exists in the original text.
    ignoreBOM: true,
  }).decode(buffer);
}

// =====================================================
// VERIFIED HADITH DECOMPRESSION
// =====================================================

export function decompressHadithText({ blob, utf8Bytes, sha256 }) {
  validateBlob(blob);

  validateUtf8Bytes(utf8Bytes);

  validateSha256(sha256);

  // Limit decompression to the original
  // expected UTF-8 byte length.

  const restored = inflateRawSync(blob, {
    maxOutputLength: utf8Bytes,
  });

  assert(
    restored.length === utf8Bytes,
    "Decompressed Hadith byte length mismatch.",
  );

  const restoredHash = calculateSha256(restored);

  assert(restoredHash === sha256, "Decompressed Hadith SHA256 mismatch.");

  const text = decodeUtf8(restored);

  validateText(text);

  // Verify that UTF-8 decoding did not change
  // any original bytes.

  const encoded = Buffer.from(text, "utf8");

  assert(encoded.equals(restored), "Hadith UTF-8 round-trip mismatch.");

  return text;
}

// =====================================================
// PERMANENT LOSSLESS HADITH COMPRESSION
// =====================================================

export function compressHadithText(text) {
  validateText(text);

  // Never trim, normalize or modify the
  // original Arabic or Urdu content.

  const original = Buffer.from(text, HADITH_COMPRESSION_CONFIG.encoding);

  const utf8Bytes = original.length;

  const sha256 = calculateSha256(original);

  validateUtf8Bytes(utf8Bytes);

  const blob = deflateRawSync(original, {
    level: HADITH_COMPRESSION_CONFIG.level,
  });

  validateBlob(blob);

  const result = {
    blob,
    utf8Bytes,
    sha256,
  };

  // Every compressed record must pass an
  // immediate, verified lossless round trip.

  const restored = decompressHadithText(result);

  assert(restored === text, "Hadith compression Unicode verification failed.");

  assert(
    Buffer.from(restored, "utf8").equals(original),
    "Hadith compression binary verification failed.",
  );

  return result;
}

// =====================================================
// COMPRESSION STATISTICS
// =====================================================

export function getHadithCompressionStatistics({ blob, utf8Bytes }) {
  validateBlob(blob);

  validateUtf8Bytes(utf8Bytes);

  const compressedBytes = blob.byteLength;

  const savedBytes = utf8Bytes - compressedBytes;

  const reductionPercent = (savedBytes / utf8Bytes) * 100;

  return {
    originalBytes: utf8Bytes,

    compressedBytes,

    savedBytes,

    reductionPercent: Number(reductionPercent.toFixed(2)),
  };
}
