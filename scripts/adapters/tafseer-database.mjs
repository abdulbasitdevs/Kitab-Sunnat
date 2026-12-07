import assert from "node:assert/strict";
import { deflateRawSync, inflateRawSync } from "node:zlib";

// --------------------------------------------------
// PERMANENT TAFSEER DATABASE SCHEMA
// --------------------------------------------------

export function createTafseerTables(db) {
  db.exec(`
    CREATE TABLE tafseer_sources (
      id TEXT PRIMARY KEY NOT NULL,
      language TEXT NOT NULL,
      book_name TEXT NOT NULL,
      book_name_urdu TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_name_urdu TEXT NOT NULL,
      edition TEXT NOT NULL,
      source_provider TEXT NOT NULL,
      source_url TEXT NOT NULL,
      source_sha256 TEXT NOT NULL,
      metadata_json TEXT NOT NULL,

      original_edition_verified INTEGER NOT NULL DEFAULT 0
        CHECK (original_edition_verified IN (0, 1)),

      redistribution_verified INTEGER NOT NULL DEFAULT 0
        CHECK (redistribution_verified IN (0, 1)),

      approved_for_public_release INTEGER NOT NULL DEFAULT 0
        CHECK (approved_for_public_release IN (0, 1))
    );

    CREATE TABLE tafseer_notes (
      source_id TEXT NOT NULL,
      note_id TEXT NOT NULL,
   text_tafseer BLOB NOT NULL
  CHECK (typeof(text_tafseer) = 'blob' AND length(text_tafseer) > 0),
      source_url TEXT NOT NULL,

      is_supplementary INTEGER NOT NULL DEFAULT 0
        CHECK (is_supplementary IN (0, 1)),

      PRIMARY KEY (source_id, note_id),

      FOREIGN KEY (source_id)
        REFERENCES tafseer_sources(id)
    );

    CREATE TABLE tafseer_ayah_links (
      source_id TEXT NOT NULL,
      note_id TEXT NOT NULL,
      ayah_id INTEGER NOT NULL,
      reference_label TEXT NOT NULL,

      position INTEGER NOT NULL
        CHECK (position > 0),

      PRIMARY KEY (source_id, ayah_id, note_id),

      UNIQUE (source_id, ayah_id, position),

      FOREIGN KEY (source_id, note_id)
        REFERENCES tafseer_notes(source_id, note_id),

      FOREIGN KEY (ayah_id)
        REFERENCES ayahs(id)
    );

    CREATE INDEX idx_tafseer_links_ayah
      ON tafseer_ayah_links(ayah_id, source_id, position);

    CREATE INDEX idx_tafseer_links_note
      ON tafseer_ayah_links(source_id, note_id, ayah_id);
  `);

  console.log("✅ Permanent Tafseer tables created");
}

// --------------------------------------------------
// IMPORT VALIDATED TAFSEER SOURCES
// --------------------------------------------------

export function importTafseerSources(db, sources) {
  const insertSource = db.prepare(`
    INSERT INTO tafseer_sources (
      id,
      language,
      book_name,
      book_name_urdu,
      author_name,
      author_name_urdu,
      edition,
      source_provider,
      source_url,
      source_sha256,
      metadata_json,
      original_edition_verified,
      redistribution_verified,
      approved_for_public_release
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
  `);

  const insertNote = db.prepare(`
    INSERT INTO tafseer_notes (
      source_id,
      note_id,
      text_tafseer,
      source_url,
      is_supplementary
    )
    VALUES (?, ?, ?, ?, ?);
  `);

  const insertAyahLink = db.prepare(`
    INSERT INTO tafseer_ayah_links (
      source_id,
      note_id,
      ayah_id,
      reference_label,
      position
    )
    VALUES (?, ?, ?, ?, ?);
  `);

  const statistics = {
    sourceCount: 0,
    noteCount: 0,
    linkCount: 0,
    supplementaryNoteCount: 0,
  };

  for (const source of sources) {
    const { id, metadata, actualHash, notes, ayahLinks } = source;

    assert.equal(
      metadata.licensing?.approvedForPublicRelease,
      false,
      `Unexpected public release approval: ${id}`,
    );

    insertSource.run(
      id,
      metadata.language,
      metadata.book.name,
      metadata.book.nameUrdu,
      metadata.author.name,
      metadata.author.nameUrdu,
      metadata.edition,
      metadata.source.provider,
      metadata.source.resourceUrl,
      actualHash,
      JSON.stringify(metadata),
      0,
      0,
      0,
    );

    statistics.sourceCount++;

    // Store original Tafseer text using lossless compression.

    for (const note of notes) {
      const originalBytes = Buffer.from(note.text, "utf8");

      const compressedBytes = deflateRawSync(originalBytes);

      assert.ok(
        inflateRawSync(compressedBytes).equals(originalBytes),
        `Tafseer compression verification failed: ${note.noteId}`,
      );

      insertNote.run(
        id,
        note.noteId,
        compressedBytes,
        note.sourceUrl,
        note.isSupplementary ? 1 : 0,
      );

      statistics.noteCount++;

      if (note.isSupplementary) {
        statistics.supplementaryNoteCount++;
      }
    }

    // Preserve original Ayah references and note ordering.

    for (const link of ayahLinks) {
      insertAyahLink.run(
        id,
        link.noteId,
        link.ayahId,
        link.referenceLabel,
        link.position,
      );

      statistics.linkCount++;
    }

    console.log(`✅ Tafseer source imported: ${id}`);

    console.log(`✅ ${notes.length} Tafseer notes imported`);

    console.log(`✅ ${ayahLinks.length} Ayah links imported`);
  }

  return statistics;
}

// --------------------------------------------------
// VERIFY IMPORTED TAFSEER CONTENT
// --------------------------------------------------

export function verifyImportedTafseers(db, sources, statistics) {
  const getSource = db.prepare(`
    SELECT *
    FROM tafseer_sources
    WHERE id = ?;
  `);

  const getNotes = db.prepare(`
    SELECT
      note_id,
      text_tafseer,
      source_url,
      is_supplementary
    FROM tafseer_notes
    WHERE source_id = ?;
  `);

  const getAyahLinks = db.prepare(`
    SELECT
      note_id,
      ayah_id,
      reference_label,
      position
    FROM tafseer_ayah_links
    WHERE source_id = ?
    ORDER BY ayah_id ASC, position ASC;
  `);

  for (const source of sources) {
    const storedSource = getSource.get(source.id);

    assert.ok(storedSource, `Imported Tafseer source missing: ${source.id}`);

    assert.equal(
      storedSource.source_sha256,
      source.actualHash,
      `Tafseer source fingerprint mismatch: ${source.id}`,
    );

    assert.equal(
      storedSource.metadata_json,
      JSON.stringify(source.metadata),
      `Tafseer metadata mismatch: ${source.id}`,
    );

    assert.equal(
      storedSource.approved_for_public_release,
      0,
      `Unexpected release approval: ${source.id}`,
    );

    const storedNotes = getNotes.all(source.id);

    assert.equal(
      storedNotes.length,
      source.notes.length,
      `Tafseer note count mismatch: ${source.id}`,
    );

    const storedNoteMap = new Map(
      storedNotes.map((note) => [note.note_id, note]),
    );

    for (const expected of source.notes) {
      const actual = storedNoteMap.get(expected.noteId);

      assert.ok(actual, `Missing imported note: ${expected.noteId}`);

      assert.ok(
        actual.text_tafseer instanceof Uint8Array,
        `Invalid compressed Tafseer storage: ${expected.noteId}`,
      );

      const restoredBytes = inflateRawSync(actual.text_tafseer);

      assert.ok(
        restoredBytes.equals(Buffer.from(expected.text, "utf8")),
        `Original Tafseer bytes changed: ${expected.noteId}`,
      );

      assert.equal(
        restoredBytes.toString("utf8"),
        expected.text,
        `Original Tafseer text changed: ${expected.noteId}`,
      );

      assert.equal(
        actual.source_url,
        expected.sourceUrl,
        `Tafseer attribution changed: ${expected.noteId}`,
      );

      assert.equal(
        actual.is_supplementary,
        expected.isSupplementary ? 1 : 0,
        `Supplementary status mismatch: ${expected.noteId}`,
      );
    }

    const storedLinks = getAyahLinks.all(source.id);

    const expectedLinks = [...source.ayahLinks].sort(
      (a, b) => a.ayahId - b.ayahId || a.position - b.position,
    );

    assert.equal(
      storedLinks.length,
      expectedLinks.length,
      `Tafseer link count mismatch: ${source.id}`,
    );

    for (let i = 0; i < expectedLinks.length; i++) {
      const actual = storedLinks[i];
      const expected = expectedLinks[i];

      assert.equal(
        actual.note_id,
        expected.noteId,
        "Tafseer note reference mismatch.",
      );

      assert.equal(
        actual.ayah_id,
        expected.ayahId,
        "Tafseer Ayah mapping mismatch.",
      );

      assert.equal(
        actual.reference_label,
        expected.referenceLabel,
        "Tafseer reference label mismatch.",
      );

      assert.equal(
        actual.position,
        expected.position,
        "Tafseer note ordering mismatch.",
      );
    }

    const coveredAyahs = new Set(storedLinks.map((link) => link.ayah_id)).size;

    assert.equal(
      coveredAyahs,
      source.statistics.ayahsWithNotes,
      `Tafseer Ayah coverage mismatch: ${source.id}`,
    );

    console.log(
      `✅ ${source.id}: all original Tafseer notes verified unchanged`,
    );

    console.log(`✅ ${source.id}: all Ayah mappings verified`);

    console.log(`✅ ${source.id}: note ordering and attribution verified`);
  }

  // Verify global database statistics.

  const sourceCount = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM tafseer_sources;
    `,
    )
    .get().total;

  const noteCount = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM tafseer_notes;
    `,
    )
    .get().total;

  const linkCount = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM tafseer_ayah_links;
    `,
    )
    .get().total;

  const supplementaryNoteCount = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM tafseer_notes
      WHERE is_supplementary = 1;
    `,
    )
    .get().total;

  const approvedSources = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM tafseer_sources
      WHERE approved_for_public_release <> 0;
    `,
    )
    .get().total;

  const orphanNotes = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM tafseer_notes AS n
      WHERE NOT EXISTS (
        SELECT 1
        FROM tafseer_ayah_links AS l
        WHERE l.source_id = n.source_id
          AND l.note_id = n.note_id
      );
    `,
    )
    .get().total;

  const expectedNotes = sources.reduce(
    (total, source) => total + source.notes.length,
    0,
  );

  const expectedLinks = sources.reduce(
    (total, source) => total + source.ayahLinks.length,
    0,
  );

  const expectedSupplementaryNotes = sources.reduce(
    (total, source) =>
      total + source.notes.filter((note) => note.isSupplementary).length,
    0,
  );

  assert.equal(sourceCount, sources.length);
  assert.equal(sourceCount, statistics.sourceCount);

  assert.equal(noteCount, expectedNotes);
  assert.equal(noteCount, statistics.noteCount);

  assert.equal(linkCount, expectedLinks);
  assert.equal(linkCount, statistics.linkCount);

  assert.equal(supplementaryNoteCount, expectedSupplementaryNotes);

  assert.equal(supplementaryNoteCount, statistics.supplementaryNoteCount);

  assert.equal(approvedSources, 0);
  assert.equal(orphanNotes, 0);

  const violations = db.prepare("PRAGMA foreign_key_check;").all();

  assert.equal(
    violations.length,
    0,
    "Tafseer foreign key violations detected.",
  );

  console.log("✅ All Tafseer database statistics verified");
  console.log("✅ No orphan Tafseer notes");
  console.log("✅ Tafseer foreign keys verified");

  return {
    sourceCount,
    noteCount,
    linkCount,
    supplementaryNoteCount,
  };
}
