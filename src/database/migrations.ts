import type { SQLiteDatabase } from "expo-sqlite";
import { DATABASE_VERSION, INITIAL_SCHEMA } from "./schema";

type Migration = {
  version: number;
  sql: string;
};

const migrations: Migration[] = [
  {
    version: 1,
    sql: INITIAL_SCHEMA,
  },
];

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const result = await db.getFirstAsync<{
    user_version: number;
  }>("PRAGMA user_version;");

  let currentVersion = result?.user_version ?? 0;

  if (currentVersion > DATABASE_VERSION) {
    throw new Error("Database version is newer than supported.");
  }

  for (const migration of migrations) {
    if (migration.version <= currentVersion) {
      continue;
    }

    if (migration.version !== currentVersion + 1) {
      throw new Error("Missing database migration.");
    }

    await db.withTransactionAsync(async () => {
      await db.execAsync(migration.sql);

      await db.execAsync(`PRAGMA user_version = ${migration.version};`);
    });

    currentVersion = migration.version;

    if (__DEV__) {
      console.log(`Database migration ${currentVersion} completed`);
    }
  }

  if (currentVersion !== DATABASE_VERSION) {
    throw new Error("Database migration incomplete.");
  }
}
