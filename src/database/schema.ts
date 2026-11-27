export const DATABASE_VERSION = 1;

export const INITIAL_SCHEMA = `
  CREATE TABLE IF NOT EXISTS surahs (
    id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 114),
    name_arabic TEXT NOT NULL,
    name_english TEXT NOT NULL,
    meaning_english TEXT NOT NULL,
    revelation_type TEXT NOT NULL
      CHECK (revelation_type IN ('meccan', 'medinan')),
    total_ayahs INTEGER NOT NULL CHECK (total_ayahs > 0)
  );

  CREATE TABLE IF NOT EXISTS ayahs (
    id INTEGER PRIMARY KEY,
    surah_id INTEGER NOT NULL,
    ayah_number INTEGER NOT NULL CHECK (ayah_number > 0),
    text_arabic TEXT NOT NULL,

    UNIQUE (surah_id, ayah_number),

    FOREIGN KEY (surah_id)
      REFERENCES surahs(id)
  );

  CREATE TABLE IF NOT EXISTS juz (
    id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 30),
    name_arabic TEXT NOT NULL,
    start_ayah_id INTEGER NOT NULL,
    end_ayah_id INTEGER NOT NULL,

    CHECK (start_ayah_id <= end_ayah_id),

    FOREIGN KEY (start_ayah_id)
      REFERENCES ayahs(id),

    FOREIGN KEY (end_ayah_id)
      REFERENCES ayahs(id)
  );

  CREATE TABLE IF NOT EXISTS translators (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    work_title TEXT NOT NULL,
    language_code TEXT NOT NULL,
    source_url TEXT NOT NULL,
    license TEXT NOT NULL,
    source_version TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS translations (
    ayah_id INTEGER NOT NULL,
    translator_id TEXT NOT NULL,
    text TEXT NOT NULL,

    PRIMARY KEY (ayah_id, translator_id),

    FOREIGN KEY (ayah_id)
      REFERENCES ayahs(id),

    FOREIGN KEY (translator_id)
      REFERENCES translators(id)
  );

  CREATE TABLE IF NOT EXISTS tafseer_sources (
    id TEXT PRIMARY KEY NOT NULL,
    scholar_name TEXT NOT NULL,
    book_name TEXT NOT NULL,
    language_code TEXT NOT NULL,
    source_url TEXT NOT NULL,
    license TEXT NOT NULL,
    source_version TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tafseer_entries (
    id INTEGER PRIMARY KEY,
    source_id TEXT NOT NULL,
    start_ayah_id INTEGER NOT NULL,
    end_ayah_id INTEGER NOT NULL,
    text TEXT NOT NULL,

    CHECK (start_ayah_id <= end_ayah_id),

    UNIQUE (source_id, start_ayah_id, end_ayah_id),

    FOREIGN KEY (source_id)
      REFERENCES tafseer_sources(id),

    FOREIGN KEY (start_ayah_id)
      REFERENCES ayahs(id),

    FOREIGN KEY (end_ayah_id)
      REFERENCES ayahs(id)
  );

  CREATE INDEX IF NOT EXISTS idx_translations_translator
    ON translations(translator_id, ayah_id);

  CREATE INDEX IF NOT EXISTS idx_translators_language
    ON translators(language_code);

  CREATE INDEX IF NOT EXISTS idx_tafseer_ayah_range
    ON tafseer_entries(start_ayah_id, end_ayah_id);

  CREATE INDEX IF NOT EXISTS idx_tafseer_language
    ON tafseer_sources(language_code);
`;
