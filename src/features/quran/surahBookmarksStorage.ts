import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "kitab-sunnat:surah-bookmarks:v1";

let pendingWrite: Promise<void> = Promise.resolve();

export async function loadSurahBookmarks(): Promise<number[]> {
  await pendingWrite;
  const raw = await AsyncStorage.getItem(KEY);
  if (raw === null) return [];
  const data: unknown = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("Invalid bookmark data");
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

export async function saveSurahBookmarks(ids: number[]): Promise<void> {
  const write = pendingWrite.then(() =>
    AsyncStorage.setItem(KEY, JSON.stringify(ids)),
  );
  pendingWrite = write.catch(() => {});
  return write;
}
