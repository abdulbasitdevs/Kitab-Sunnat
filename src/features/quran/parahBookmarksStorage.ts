import AsyncStorage from "@react-native-async-storage/async-storage";

import type { QuranBookmarkMode } from "./surahBookmarksStorage";

// ==========================================
// PARAH BOOKMARK STORAGE KEYS
// ==========================================

const STORAGE_KEYS: Record<QuranBookmarkMode, string> = {
  translation: "kitab-sunnat:parah-bookmarks:v1",
  uthmani: "kitab-sunnat:uthmani-parah-bookmarks:v1",
};

// ==========================================
// SEQUENTIAL STORAGE WRITES
// ==========================================

const pendingWrites: Record<QuranBookmarkMode, Promise<void>> = {
  translation: Promise.resolve(),
  uthmani: Promise.resolve(),
};

// ==========================================
// LOAD PARAH BOOKMARKS
// ==========================================

export async function loadParahBookmarks(
  mode: QuranBookmarkMode = "translation",
): Promise<number[]> {
  await pendingWrites[mode];

  const raw = await AsyncStorage.getItem(STORAGE_KEYS[mode]);

  if (raw === null) return [];

  const data: unknown = JSON.parse(raw);

  if (!Array.isArray(data)) {
    throw new Error("Invalid Parah bookmark data");
  }

  return [
    ...new Set(
      data.filter(
        (id): id is number =>
          typeof id === "number" && Number.isInteger(id) && id >= 1 && id <= 30,
      ),
    ),
  ];
}

// ==========================================
// SAVE PARAH BOOKMARKS
// ==========================================

export async function saveParahBookmarks(
  ids: number[],
  mode: QuranBookmarkMode = "translation",
): Promise<void> {
  const write = pendingWrites[mode].then(() =>
    AsyncStorage.setItem(STORAGE_KEYS[mode], JSON.stringify(ids)),
  );

  pendingWrites[mode] = write.catch(() => {});

  return write;
}
