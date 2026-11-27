import type { SQLiteDatabase } from "expo-sqlite";
import { getDatabase } from "./connection";
import { runMigrations } from "./migrations";

let initializationPromise: Promise<SQLiteDatabase> | null = null;

async function prepareDatabase(): Promise<SQLiteDatabase> {
  const db = await getDatabase();

  await db.execAsync("PRAGMA foreign_keys = ON;");

  await runMigrations(db);

  if (__DEV__) {
    console.log("Kitab o Sunnat database initialized");
  }

  return db;
}

export function initializeDatabase(): Promise<SQLiteDatabase> {
  if (!initializationPromise) {
    initializationPromise = prepareDatabase().catch((error) => {
      initializationPromise = null;
      throw error;
    });
  }

  return initializationPromise;
}
