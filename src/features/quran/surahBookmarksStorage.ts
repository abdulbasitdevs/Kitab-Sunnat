import AsyncStorage from "@react-native-async-storage/async-storage";

export type QuranBookmarkMode = "translation" | "uthmani";

const STORAGE_KEYS: Record<QuranBookmarkMode, string> = {
  translation: "kitab-sunnat:surah-bookmarks:v1",
  uthmani: "kitab-sunnat:uthmani-surah-bookmarks:v1",
};

const pendingWrites: Record<QuranBookmarkMode, Promise<void>> = {
  translation: Promise.resolve(),
  uthmani: Promise.resolve(),
};

export async function loadSurahBookmarks(
  mode: QuranBookmarkMode = "translation",
): Promise<number[]> {
  await pendingWrites[mode];

  const raw = await AsyncStorage.getItem(STORAGE_KEYS[mode]);

  if (raw === null) return [];

  const data: unknown = JSON.parse(raw);

  if (!Array.isArray(data)) {
    throw new Error("Invalid bookmark data");
  }

  return [
    ...new Set(
      data.filter(
        (id): id is number =>
          typeof id === "number" &&
          Number.isInteger(id) &&
          id >= 1 &&
          id <= 114,
      ),
    ),
  ];
}

export async function saveSurahBookmarks(
  ids: number[],
  mode: QuranBookmarkMode = "translation",
): Promise<void> {
  const write = pendingWrites[mode].then(() =>
    AsyncStorage.setItem(STORAGE_KEYS[mode], JSON.stringify(ids)),
  );

  pendingWrites[mode] = write.catch(() => {});

  return write;
}
