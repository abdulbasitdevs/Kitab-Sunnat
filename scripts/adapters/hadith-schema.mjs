export const HADITH_SCHEMA_VERSION = 2;

// --------------------------------------------------
// PERMANENT HADITH DATABASE SCHEMA
// --------------------------------------------------

const HADITH_SCHEMA_SQL = `
  CREATE TABLE dataset_metadata (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  ) STRICT;

  -- ------------------------------------------------
  -- HADITH COLLECTIONS
  -- ------------------------------------------------

  CREATE TABLE hadith_collections (
    id TEXT PRIMARY KEY NOT NULL,

    name_arabic TEXT NOT NULL,
    name_urdu TEXT NOT NULL,
    name_english TEXT NOT NULL,

    author_arabic TEXT,
    author_urdu TEXT,
    author_english TEXT,

    display_order INTEGER NOT NULL UNIQUE
      CHECK (display_order > 0),

    CHECK (length(trim(id)) > 0),
    CHECK (length(trim(name_arabic)) > 0),
    CHECK (length(trim(name_urdu)) > 0),
    CHECK (length(trim(name_english)) > 0)
  ) STRICT;

  -- ------------------------------------------------
  -- HADITH EDITIONS AND SOURCES
  -- ------------------------------------------------

  CREATE TABLE hadith_editions (
    id TEXT PRIMARY KEY NOT NULL,

    collection_id TEXT NOT NULL,

    edition_name TEXT NOT NULL,
    source_provider TEXT NOT NULL,
    source_url TEXT NOT NULL,

    metadata_json TEXT NOT NULL DEFAULT '{}'
      CHECK (json_valid(metadata_json)),

    display_order INTEGER NOT NULL
      CHECK (display_order > 0),

    edition_verified INTEGER NOT NULL DEFAULT 0
      CHECK (edition_verified IN (0, 1)),

    content_audit_complete INTEGER NOT NULL DEFAULT 0
      CHECK (content_audit_complete IN (0, 1)),

    redistribution_approved INTEGER NOT NULL DEFAULT 0
      CHECK (redistribution_approved IN (0, 1)),

    approved_for_public_release INTEGER NOT NULL DEFAULT 0
      CHECK (approved_for_public_release IN (0, 1)),

    CHECK (
      approved_for_public_release = 0
      OR (
        edition_verified = 1
        AND content_audit_complete = 1
        AND redistribution_approved = 1
      )
    ),

    UNIQUE (collection_id, display_order),

    FOREIGN KEY (collection_id)
      REFERENCES hadith_collections(id)
  ) STRICT;

  -- ------------------------------------------------
  -- CANONICAL KITAB MAPPING
  -- ------------------------------------------------

  CREATE TABLE hadith_kitabs (
    id TEXT PRIMARY KEY NOT NULL,

    edition_id TEXT NOT NULL,

    source_kitab_key TEXT NOT NULL,
    kitab_number TEXT,

    kitab_arabic TEXT NOT NULL,
    kitab_urdu TEXT NOT NULL,

    display_order INTEGER NOT NULL
      CHECK (display_order > 0),

    start_hadith_number TEXT,
    end_hadith_number TEXT,

    CHECK (length(trim(source_kitab_key)) > 0),
    CHECK (length(trim(kitab_arabic)) > 0),
    CHECK (length(trim(kitab_urdu)) > 0),

    UNIQUE (id, edition_id),
    UNIQUE (edition_id, source_kitab_key),
    UNIQUE (edition_id, display_order),

    FOREIGN KEY (edition_id)
      REFERENCES hadith_editions(id)
  ) STRICT;

  -- ------------------------------------------------
  -- ORIGINAL ARABIC HADITH RECORDS
  -- ------------------------------------------------

  CREATE TABLE hadith_records (
    id TEXT PRIMARY KEY NOT NULL,

    edition_id TEXT NOT NULL,
    kitab_id TEXT NOT NULL,

    source_record_key TEXT NOT NULL,

    hadith_number TEXT,

    display_order INTEGER NOT NULL
      CHECK (display_order > 0),

    arabic_with_sanad BLOB
      CHECK (length(arabic_with_sanad) > 0),

    arabic_utf8_bytes INTEGER
      CHECK (arabic_utf8_bytes > 0),

    arabic_sha256 TEXT
      CHECK (length(arabic_sha256) = 64),

    source_url TEXT,

    grade TEXT,
    grade_by TEXT,

    muwatta_json TEXT
      CHECK (
        muwatta_json IS NULL OR
        (
          edition_id = 'muwatta_malik_yahya_iub'
          AND json_valid(muwatta_json)
        )
      ),

    CHECK (
      (
        arabic_with_sanad IS NOT NULL
        AND arabic_utf8_bytes IS NOT NULL
        AND arabic_sha256 IS NOT NULL
      )
      OR (
        edition_id = 'muwatta_malik_yahya_iub'
        AND hadith_number IS NOT NULL
        AND hadith_number = '1179'
        AND arabic_with_sanad IS NULL
        AND arabic_utf8_bytes IS NULL
        AND arabic_sha256 IS NULL
      )
    ),

    CHECK (
      (grade IS NULL AND grade_by IS NULL)
      OR (
        edition_id = 'muwatta_malik_yahya_iub'
        AND grade IS NOT NULL
        AND length(trim(grade)) > 0
        AND grade_by IS NULL
      )
      OR (
        grade IS NOT NULL
        AND grade_by IS NOT NULL
        AND length(trim(grade)) > 0
        AND length(trim(grade_by)) > 0
      )
    ),

    CHECK (length(trim(source_record_key)) > 0),

    UNIQUE (id, edition_id),
    UNIQUE (edition_id, source_record_key),
    UNIQUE (edition_id, display_order),

    FOREIGN KEY (edition_id)
      REFERENCES hadith_editions(id),

    FOREIGN KEY (kitab_id, edition_id)
      REFERENCES hadith_kitabs(id, edition_id)
  ) STRICT;

  -- ------------------------------------------------
  -- TRANSLATION SOURCE ATTRIBUTION
  -- ------------------------------------------------

  CREATE TABLE hadith_translation_sources (
    id TEXT PRIMARY KEY NOT NULL,

    edition_id TEXT NOT NULL,

    language_code TEXT NOT NULL,

    translator_name TEXT NOT NULL,
    translator_name_urdu TEXT,

    edition_name TEXT,
    source_provider TEXT NOT NULL,
    source_url TEXT NOT NULL,

    metadata_json TEXT NOT NULL DEFAULT '{}'
      CHECK (json_valid(metadata_json)),

    display_order INTEGER NOT NULL
      CHECK (display_order > 0),

    attribution_verified INTEGER NOT NULL DEFAULT 0
      CHECK (attribution_verified IN (0, 1)),

    content_audit_complete INTEGER NOT NULL DEFAULT 0
      CHECK (content_audit_complete IN (0, 1)),

    redistribution_approved INTEGER NOT NULL DEFAULT 0
      CHECK (redistribution_approved IN (0, 1)),

    approved_for_public_release INTEGER NOT NULL DEFAULT 0
      CHECK (approved_for_public_release IN (0, 1)),

    CHECK (length(trim(language_code)) > 0),
    CHECK (length(trim(translator_name)) > 0),

    CHECK (
      approved_for_public_release = 0
      OR (
        attribution_verified = 1
        AND content_audit_complete = 1
        AND redistribution_approved = 1
      )
    ),

    UNIQUE (id, edition_id),
    UNIQUE (edition_id, display_order),

    FOREIGN KEY (edition_id)
      REFERENCES hadith_editions(id)
  ) STRICT;

  -- ------------------------------------------------
  -- COMPRESSED HADITH TRANSLATIONS
  -- --------------------------------------------------

  CREATE TABLE hadith_translations (
    hadith_id TEXT NOT NULL,
    edition_id TEXT NOT NULL,

    translation_source_id TEXT NOT NULL,

    translation_text BLOB NOT NULL
      CHECK (length(translation_text) > 0),

    translation_utf8_bytes INTEGER NOT NULL
      CHECK (translation_utf8_bytes > 0),

    translation_sha256 TEXT NOT NULL
      CHECK (length(translation_sha256) = 64),

    source_url TEXT,

    PRIMARY KEY (hadith_id, translation_source_id),

    FOREIGN KEY (hadith_id, edition_id)
      REFERENCES hadith_records(id, edition_id),

    FOREIGN KEY (translation_source_id, edition_id)
      REFERENCES hadith_translation_sources(id, edition_id)
  ) STRICT;

  -- ------------------------------------------------
  -- ALTERNATIVE HADITH NUMBERING SYSTEMS
  -- ------------------------------------------------

  CREATE TABLE hadith_numberings (
    hadith_id TEXT NOT NULL,

    numbering_system TEXT NOT NULL,
    number_label TEXT NOT NULL,

    CHECK (length(trim(numbering_system)) > 0),
    CHECK (length(trim(number_label)) > 0),

    PRIMARY KEY (
      hadith_id,
      numbering_system,
      number_label
    ),

    FOREIGN KEY (hadith_id)
      REFERENCES hadith_records(id)
  ) STRICT;

  -- ------------------------------------------------
  -- PERFORMANCE INDEXES
  -- ------------------------------------------------

  CREATE INDEX idx_hadith_records_kitab_order
    ON hadith_records (
      edition_id,
      kitab_id,
      display_order
    );

  CREATE INDEX idx_hadith_records_number
    ON hadith_records (
      edition_id,
      hadith_number
    );

  CREATE INDEX idx_hadith_kitabs_number
    ON hadith_kitabs (
      edition_id,
      kitab_number
    );

  CREATE INDEX idx_hadith_translation_sources_language
    ON hadith_translation_sources (
      edition_id,
      language_code,
      display_order
    );

  CREATE INDEX idx_hadith_translations_source
    ON hadith_translations (
      translation_source_id,
      edition_id
    );

  CREATE INDEX idx_hadith_numberings_lookup
    ON hadith_numberings (
      numbering_system,
      number_label,
      hadith_id
    );
`;

// --------------------------------------------------
// CREATE HADITH SCHEMA
// --------------------------------------------------

export function createHadithSchema(db) {
  db.exec("PRAGMA foreign_keys = ON;");

  const protection = db.prepare("PRAGMA foreign_keys;").get();

  if (protection?.foreign_keys !== 1) {
    throw new Error("Hadith database foreign key protection is unavailable.");
  }

  db.exec("BEGIN IMMEDIATE;");

  try {
    db.exec(HADITH_SCHEMA_SQL);

    db.exec(`PRAGMA user_version = ${HADITH_SCHEMA_VERSION};`);

    db.prepare(
      `
      INSERT INTO dataset_metadata (key, value)
      VALUES (?, ?);
    `,
    ).run("schema_version", String(HADITH_SCHEMA_VERSION));

    db.exec("COMMIT;");
  } catch (error) {
    db.exec("ROLLBACK;");

    throw error;
  }
}
