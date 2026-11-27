import {
  importDatabaseFromAssetAsync,
  openDatabaseAsync,
  type SQLiteDatabase,
} from "expo-sqlite";

// Development uses V3.
// Production continues to use verified V2 content.

const USE_DEVELOPMENT_CONTENT = __DEV__;

const DATABASE_NAME = USE_DEVELOPMENT_CONTENT
  ? "quran-content-v3.dev.db"
  : "quran-content-v2.db";

const DATABASE_ASSET = USE_DEVELOPMENT_CONTENT
  ? require("../../assets/database/quran-content-v3.dev.db")
  : require("../../assets/database/quran-content-v2.db");

const EXPECTED_CONTENT_VERSION = USE_DEVELOPMENT_CONTENT ? "3" : "2";

let databasePromise: Promise<SQLiteDatabase> | null = null;

async function prepareQuranDatabase(): Promise<SQLiteDatabase> {
  await importDatabaseFromAssetAsync(DATABASE_NAME, {
    assetId: DATABASE_ASSET,
    forceOverwrite: false,
  });

  const db = await openDatabaseAsync(DATABASE_NAME);

  try {
    await db.execAsync("PRAGMA query_only = ON;");

    // Verify total Surahs.

    const surahs = await db.getFirstAsync<{
      total: number;
    }>("SELECT COUNT(*) AS total FROM surahs;");

    // Verify total Ayahs.

    const ayahs = await db.getFirstAsync<{
      total: number;
    }>("SELECT COUNT(*) AS total FROM ayahs;");

    // Verify total Parahs.

    const juzs = await db.getFirstAsync<{
      total: number;
    }>("SELECT COUNT(*) AS total FROM juz;");

    // Verify database content version.

    const version = await db.getFirstAsync<{
      value: string;
    }>(
      `
        SELECT value
        FROM dataset_metadata
        WHERE key = ?;
      `,
      "content_version",
    );

    // Verify complete Parah coverage.

    const coverage = await db.getFirstAsync<{
      total: number;
    }>("SELECT SUM(total_ayahs) AS total FROM juz;");

    // Validate original Quran content.

    if (
      surahs?.total !== 114 ||
      ayahs?.total !== 6236 ||
      juzs?.total !== 30 ||
      coverage?.total !== 6236 ||
      version?.value !== EXPECTED_CONTENT_VERSION
    ) {
      throw new Error(
        `Quran content database V${EXPECTED_CONTENT_VERSION} validation failed.`,
      );
    }

    // Verify development-only translation content.

    if (USE_DEVELOPMENT_CONTENT) {
      const buildType = await db.getFirstAsync<{
        value: string;
      }>(
        `
          SELECT value
          FROM dataset_metadata
          WHERE key = ?;
        `,
        "build_type",
      );

      if (buildType?.value !== "development_only") {
        throw new Error("Unexpected Quran development database type.");
      }

      // Verify Maududi translation source.

      const source = await db.getFirstAsync<{
        id: string;
        language: string;
        approved_for_public_release: number;
      }>(
        `
          SELECT
            id,
            language,
            approved_for_public_release
          FROM translation_sources
          WHERE id = ?;
        `,
        "urdu_maududi",
      );

      if (
        source?.id !== "urdu_maududi" ||
        source.language !== "ur" ||
        source.approved_for_public_release !== 0
      ) {
        throw new Error(
          "Maududi development translation source validation failed.",
        );
      }

      // Verify all Urdu translations.

      const translations = await db.getFirstAsync<{
        total: number;
      }>(
        `
          SELECT COUNT(*) AS total
          FROM ayah_translations
          WHERE source_id = ?;
        `,
        "urdu_maududi",
      );

      if (translations?.total !== 6236) {
        throw new Error("Maududi translation completeness validation failed.");
      }

      // Verify every Arabic Ayah has a translation.

      const missingTranslations = await db.getFirstAsync<{
        total: number;
      }>(
        `
            SELECT COUNT(*) AS total
            FROM ayahs AS a
            LEFT JOIN ayah_translations AS t
              ON t.ayah_id = a.id
              AND t.source_id = ?
            WHERE t.ayah_id IS NULL
              OR TRIM(t.text_translation) = '';
          `,
        "urdu_maududi",
      );

      if (missingTranslations?.total !== 0) {
        throw new Error("Missing or empty Urdu translations detected.");
      }

      console.log("✅ Maududi Urdu translation source verified");

      console.log("✅ Total Urdu translations:", translations.total);

      console.log("✅ Missing Urdu translations:", missingTranslations.total);

      console.log(
        "⚠ Development content only — public release approval pending",
      );
    }

    // Verify read-only protection.

    const protection = await db.getFirstAsync<{
      query_only: number;
    }>("PRAGMA query_only;");

    if (protection?.query_only !== 1) {
      throw new Error("Quran database read-only protection failed.");
    }

    if (__DEV__) {
      console.log(
        `✅ Quran content database V${EXPECTED_CONTENT_VERSION} connected`,
      );

      console.log("✅ Content version:", version.value);

      console.log("✅ Total Surahs:", surahs.total);

      console.log("✅ Total Ayahs:", ayahs.total);

      console.log("✅ Total Parahs:", juzs.total);

      console.log("✅ Parah Ayah coverage:", coverage.total);

      console.log("✅ Quran database read-only protection enabled");
    }

    return db;
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}

export function getQuranDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = prepareQuranDatabase().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}
