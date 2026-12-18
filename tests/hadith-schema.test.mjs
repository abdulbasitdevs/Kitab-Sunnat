import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

import {
  createHadithSchema,
  HADITH_SCHEMA_VERSION,
} from "../scripts/adapters/hadith-schema.mjs";

// --------------------------------------------------
// ISOLATED TEST DATABASE
// --------------------------------------------------

function createTestDatabase(t) {
  const db = new DatabaseSync(":memory:");

  t.after(() => db.close());

  createHadithSchema(db);

  return db;
}

// --------------------------------------------------
// SYNTHETIC TEST FIXTURES
// --------------------------------------------------

function seedTestDatabase(db) {
  db.exec(`
    INSERT INTO hadith_collections (
      id,
      name_arabic,
      name_urdu,
      name_english,
      display_order
    ) VALUES
      ('test_bukhari', 'Test A', 'Test A', 'Test A', 1),
      ('test_muslim', 'Test B', 'Test B', 'Test B', 2);

    INSERT INTO hadith_editions (
      id,
      collection_id,
      edition_name,
      source_provider,
      source_url,
      display_order
    ) VALUES
      (
        'bukhari_test_edition',
        'test_bukhari',
        'Test Edition A',
        'Synthetic test',
        'https://example.invalid/a',
        1
      ),
      (
        'muslim_test_edition',
        'test_muslim',
        'Test Edition B',
        'Synthetic test',
        'https://example.invalid/b',
        1
      );

    INSERT INTO hadith_kitabs (
      id,
      edition_id,
      source_kitab_key,
      kitab_number,
      kitab_arabic,
      kitab_urdu,
      display_order
    ) VALUES
      (
        'bukhari_kitab_1',
        'bukhari_test_edition',
        '1',
        '1',
        'Test Kitab',
        'Test Kitab',
        1
      ),
      (
        'muslim_kitab_1',
        'muslim_test_edition',
        '1',
        '1ق',
        'Test Introduction',
        'Test Introduction',
        1
      ),
      (
        'muslim_kitab_6',
        'muslim_test_edition',
        '7',
        '6',
        'Test Kitab',
        'Test Kitab',
        7
      ),
      (
        'muslim_kitab_6m',
        'muslim_test_edition',
        '8',
        '6م',
        'Test Kitab',
        'Test Kitab',
        8
      ),
      (
        'muslim_kitab_7',
        'muslim_test_edition',
        '9',
        '7',
        'Test Kitab',
        'Test Kitab',
        9
      );

    INSERT INTO hadith_translation_sources (
      id,
      edition_id,
      language_code,
      translator_name,
      source_provider,
      source_url,
      display_order
    ) VALUES
      (
        'bukhari_test_urdu',
        'bukhari_test_edition',
        'ur',
        'Test Translator A',
        'Synthetic test',
        'https://example.invalid/a',
        1
      ),
      (
        'muslim_test_urdu',
        'muslim_test_edition',
        'ur',
        'Test Translator B',
        'Synthetic test',
        'https://example.invalid/b',
        1
      );
  `);
}

// --------------------------------------------------
// INSERT TEST HADITH
// --------------------------------------------------

function insertTestHadith(db, overrides = {}) {
  const record = {
    id: "bukhari_test_1",
    editionId: "bukhari_test_edition",
    kitabId: "bukhari_kitab_1",
    sourceRecordKey: "1",
    hadithNumber: "1",
    displayOrder: 1,
    arabicBlob: Buffer.from([1, 2, 3]),
    ...overrides,
  };

  db.prepare(
    `
    INSERT INTO hadith_records (
      id,
      edition_id,
      kitab_id,
      source_record_key,
      hadith_number,
      display_order,
      arabic_with_sanad,
      arabic_utf8_bytes,
      arabic_sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
  `,
  ).run(
    record.id,
    record.editionId,
    record.kitabId,
    record.sourceRecordKey,
    record.hadithNumber,
    record.displayOrder,
    record.arabicBlob,
    3,
    "a".repeat(64),
  );
}

// --------------------------------------------------
// INSERT TEST TRANSLATION
// --------------------------------------------------

function insertTestTranslation(db, hadithId, editionId, translationSourceId) {
  db.prepare(
    `
    INSERT INTO hadith_translations (
      hadith_id,
      edition_id,
      translation_source_id,
      translation_text,
      translation_utf8_bytes,
      translation_sha256
    ) VALUES (?, ?, ?, ?, ?, ?);
  `,
  ).run(
    hadithId,
    editionId,
    translationSourceId,
    Buffer.from([4, 5, 6]),
    3,
    "b".repeat(64),
  );
}

// --------------------------------------------------
// TEST 1: SCHEMA AND INTEGRITY
// --------------------------------------------------

test("Hadith schema version and integrity", (t) => {
  const db = createTestDatabase(t);

  assert.equal(
    db.prepare("PRAGMA user_version;").get().user_version,
    HADITH_SCHEMA_VERSION,
  );

  assert.equal(db.prepare("PRAGMA foreign_keys;").get().foreign_keys, 1);

  assert.equal(
    db.prepare("PRAGMA integrity_check;").get().integrity_check,
    "ok",
  );

  assert.equal(db.prepare("PRAGMA foreign_key_check;").all().length, 0);
});

// --------------------------------------------------
// TEST 2: ORIGINAL KITAB NUMBERING
// --------------------------------------------------

test("Original Kitab numbering and sorting are preserved", (t) => {
  const db = createTestDatabase(t);

  seedTestDatabase(db);

  const rows = db
    .prepare(
      `
    SELECT kitab_number, display_order
    FROM hadith_kitabs
    WHERE edition_id = ?
    ORDER BY display_order;
  `,
    )
    .all("muslim_test_edition");

  assert.deepEqual(
    rows.map((row) => row.kitab_number),
    ["1ق", "6", "6م", "7"],
  );

  assert.deepEqual(
    rows.map((row) => row.display_order),
    [1, 7, 8, 9],
  );
});

// --------------------------------------------------
// TEST 3: CROSS-EDITION KITAB PROTECTION
// --------------------------------------------------

test("Hadith cannot reference another edition's Kitab", (t) => {
  const db = createTestDatabase(t);

  seedTestDatabase(db);

  insertTestHadith(db);

  assert.throws(
    () =>
      insertTestHadith(db, {
        id: "invalid_cross_edition",
        kitabId: "muslim_kitab_1",
        sourceRecordKey: "2",
        hadithNumber: "2",
        displayOrder: 2,
      }),
    /FOREIGN KEY constraint failed/i,
  );
});

// --------------------------------------------------
// TEST 4: TRANSLATION RELATIONSHIP PROTECTION
// --------------------------------------------------

test("Translation must belong to the same Hadith edition", (t) => {
  const db = createTestDatabase(t);

  seedTestDatabase(db);

  insertTestHadith(db);

  insertTestTranslation(
    db,
    "bukhari_test_1",
    "bukhari_test_edition",
    "bukhari_test_urdu",
  );

  assert.throws(
    () =>
      insertTestTranslation(
        db,
        "bukhari_test_1",
        "bukhari_test_edition",
        "muslim_test_urdu",
      ),
    /FOREIGN KEY constraint failed/i,
  );

  assert.throws(
    () =>
      insertTestTranslation(
        db,
        "bukhari_test_1",
        "muslim_test_edition",
        "muslim_test_urdu",
      ),
    /FOREIGN KEY constraint failed/i,
  );
});

// --------------------------------------------------
// TEST 5: DUPLICATE RECORD PROTECTION
// --------------------------------------------------

test("Duplicate source Hadith records are rejected", (t) => {
  const db = createTestDatabase(t);

  seedTestDatabase(db);

  insertTestHadith(db);

  assert.throws(
    () =>
      insertTestHadith(db, {
        id: "duplicate_test_record",
        displayOrder: 2,
      }),
    /UNIQUE constraint failed/i,
  );
});

// --------------------------------------------------
// TEST 6: ALTERNATIVE NUMBERING
// --------------------------------------------------

test("Alternative numbering supports repeated labels", (t) => {
  const db = createTestDatabase(t);

  seedTestDatabase(db);

  insertTestHadith(db, {
    id: "muslim_test_93",
    editionId: "muslim_test_edition",
    kitabId: "muslim_kitab_1",
    sourceRecordKey: "93",
    hadithNumber: "93",
    displayOrder: 93,
  });

  insertTestHadith(db, {
    id: "muslim_test_94",
    editionId: "muslim_test_edition",
    kitabId: "muslim_kitab_1",
    sourceRecordKey: "94",
    hadithNumber: "94",
    displayOrder: 94,
  });

  const insertNumber = db.prepare(`
    INSERT INTO hadith_numberings (
      hadith_id,
      numbering_system,
      number_label
    ) VALUES (?, ?, ?);
  `);

  insertNumber.run("muslim_test_93", "fuad_abdul_baqi", "8");

  insertNumber.run("muslim_test_94", "fuad_abdul_baqi", "8");

  const result = db
    .prepare(
      `
    SELECT COUNT(*) AS total
    FROM hadith_numberings
    WHERE numbering_system = ?
      AND number_label = ?;
  `,
    )
    .get("fuad_abdul_baqi", "8");

  assert.equal(result.total, 2);

  assert.throws(
    () => insertNumber.run("muslim_test_93", "fuad_abdul_baqi", "8"),
    /UNIQUE constraint failed/i,
  );
});

// --------------------------------------------------
// TEST 7: PUBLIC RELEASE PROTECTION
// --------------------------------------------------

test("Unapproved editions and translations cannot be released", (t) => {
  const db = createTestDatabase(t);

  seedTestDatabase(db);

  assert.throws(
    () =>
      db.exec(`
        UPDATE hadith_editions
        SET approved_for_public_release = 1
        WHERE id = 'bukhari_test_edition';
      `),
    /CHECK constraint failed/i,
  );

  assert.throws(
    () =>
      db.exec(`
        UPDATE hadith_translation_sources
        SET approved_for_public_release = 1
        WHERE id = 'bukhari_test_urdu';
      `),
    /CHECK constraint failed/i,
  );
});

// --------------------------------------------------
// TEST 8: BLOB STORAGE PROTECTION
// --------------------------------------------------

test("Arabic and translation BLOB storage constraints", (t) => {
  const db = createTestDatabase(t);

  seedTestDatabase(db);

  assert.throws(
    () =>
      insertTestHadith(db, {
        arabicBlob: Buffer.alloc(0),
      }),
    /CHECK constraint failed/i,
  );

  assert.throws(
    () =>
      insertTestHadith(db, {
        arabicBlob: "Invalid uncompressed text",
      }),
    /cannot store/i,
  );

  insertTestHadith(db);

  assert.throws(
    () =>
      db
        .prepare(
          `
        INSERT INTO hadith_translations (
          hadith_id,
          edition_id,
          translation_source_id,
          translation_text,
          translation_utf8_bytes,
          translation_sha256
        ) VALUES (?, ?, ?, ?, ?, ?);
      `,
        )
        .run(
          "bukhari_test_1",
          "bukhari_test_edition",
          "bukhari_test_urdu",
          Buffer.alloc(0),
          3,
          "b".repeat(64),
        ),
    /CHECK constraint failed/i,
  );

  insertTestTranslation(
    db,
    "bukhari_test_1",
    "bukhari_test_edition",
    "bukhari_test_urdu",
  );

  assert.equal(db.prepare("PRAGMA foreign_key_check;").all().length, 0);
});
