import { Asset } from "expo-asset";

import {
  deserializeDatabaseAsync,
  importDatabaseFromAssetAsync,
  openDatabaseAsync,
  type SQLiteDatabase,
} from "expo-sqlite";

import { Platform } from "react-native";

// --------------------------------------------------
// HADITH DATABASE CONFIGURATION
// --------------------------------------------------

const SCHEMA_VERSION = 2;
const CONTENT_REVISION = 7;
const REGISTRY_VERSION = 1;

const DATABASE_NAME = `hadith-content.dev-r${CONTENT_REVISION}.db`;

const DATABASE_ASSET: number = require("../../assets/database/hadith-content.dev.r7.db");

let databasePromise: Promise<SQLiteDatabase> | null = null;

// --------------------------------------------------
// OPEN HADITH DATABASE
// --------------------------------------------------

async function openHadithContentDatabase(): Promise<SQLiteDatabase> {
  if (Platform.OS === "web") {
    const asset = Asset.fromModule(DATABASE_ASSET);

    await asset.downloadAsync();

    const response = await fetch(asset.localUri ?? asset.uri);

    if (!response.ok) {
      throw new Error(
        `Unable to load Hadith database: HTTP ${response.status}`,
      );
    }

    const bytes = new Uint8Array(await response.arrayBuffer());

    const signature = [
      83, 81, 76, 105, 116, 101, 32, 102, 111, 114, 109, 97, 116, 32, 51, 0,
    ];

    if (
      bytes.length < 100 ||
      !signature.every((value, index) => bytes[index] === value)
    ) {
      throw new Error("Invalid bundled Hadith SQLite database.");
    }

    return deserializeDatabaseAsync(bytes);
  }

  await importDatabaseFromAssetAsync(DATABASE_NAME, {
    assetId: DATABASE_ASSET,
    forceOverwrite: false,
  });

  return openDatabaseAsync(DATABASE_NAME);
}

// --------------------------------------------------
// VALIDATE DATABASE
// --------------------------------------------------

async function validateHadithDatabase(db: SQLiteDatabase): Promise<void> {
  const version = await db.getFirstAsync<{
    user_version: number;
  }>("PRAGMA user_version;");

  if (version?.user_version !== SCHEMA_VERSION) {
    throw new Error("Unsupported Hadith database schema version.");
  }

  const rows = await db.getAllAsync<{
    key: string;
    value: string;
  }>(`
    SELECT key, value
    FROM dataset_metadata;
  `);

  const metadata = new Map(rows.map((row) => [row.key, row.value]));

  const expected = {
    schema_version: String(SCHEMA_VERSION),
    content_revision: String(CONTENT_REVISION),
    registry_version: String(REGISTRY_VERSION),
    compression_algorithm: "deflate-raw",
    compression_version: "1",
    text_encoding: "utf-8",
    storage_format: "blob",
  };

  for (const [key, value] of Object.entries(expected)) {
    if (metadata.get(key) !== value) {
      throw new Error(`Hadith database metadata mismatch: ${key}`);
    }
  }
}

// --------------------------------------------------
// PREPARE DATABASE CONNECTION
// --------------------------------------------------

async function prepareHadithDatabase(): Promise<SQLiteDatabase> {
  const db = await openHadithContentDatabase();

  try {
    await db.execAsync("PRAGMA query_only = ON;");

    await validateHadithDatabase(db);

    const protection = await db.getFirstAsync<{
      query_only: number;
    }>("PRAGMA query_only;");

    if (protection?.query_only !== 1) {
      throw new Error("Hadith database read-only protection failed.");
    }

    if (__DEV__) {
      console.log("Hadith database connected");
      console.log("Schema version:", SCHEMA_VERSION);
      console.log("Content revision:", CONTENT_REVISION);

      console.log(
        "Hadith storage mode:",
        Platform.OS === "web" ? "memory" : "disk",
      );
    }

    return db;
  } catch (error) {
    await db.closeAsync().catch(() => undefined);

    throw error;
  }
}

// --------------------------------------------------
// REUSE DATABASE CONNECTION
// --------------------------------------------------

export function getHadithDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = prepareHadithDatabase().catch((error) => {
      databasePromise = null;

      throw error;
    });
  }

  return databasePromise;
}
