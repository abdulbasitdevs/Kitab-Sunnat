import AsyncStorage from "@react-native-async-storage/async-storage";

// ==========================================
// BOOKMARK STORAGE CONFIGURATION
// ==========================================

const BOOKMARK_PREFIX = "kitab-sunnat:hadith-bookmark:";

// ==========================================
// BOOKMARK CHANGE TYPES
// ==========================================

export type HadithBookmarkChange = {
  hadithId: string;
  isBookmarked: boolean;
};

type BookmarkListener = (change: HadithBookmarkChange) => void;

// ==========================================
// BOOKMARK CHANGE LISTENERS
// ==========================================

const listeners = new Set<BookmarkListener>();

// ==========================================
// SERIALIZED STORAGE OPERATIONS
// ==========================================

let pendingWrite: Promise<void> = Promise.resolve();

// ==========================================
// GENERATE BOOKMARK STORAGE KEY
// ==========================================

function getBookmarkKey(hadithId: string): string {
  return `${BOOKMARK_PREFIX}${hadithId}`;
}

// ==========================================
// NOTIFY BOOKMARK CHANGES
// ==========================================

function notifyBookmarkChange(change: HadithBookmarkChange): void {
  for (const listener of listeners) {
    try {
      listener(change);
    } catch (cause) {
      console.error("Hadith bookmark listener failed:", cause);
    }
  }
}

// ==========================================
// SUBSCRIBE TO BOOKMARK CHANGES
// ==========================================

export function subscribeHadithBookmarks(
  listener: BookmarkListener,
): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

// ==========================================
// GET ALL SAVED HADITH BOOKMARK IDS
// ==========================================

export async function getHadithBookmarkIds(): Promise<string[]> {
  await pendingWrite;

  const keys = await AsyncStorage.getAllKeys();

  const ids = keys
    .filter((key) => key.startsWith(BOOKMARK_PREFIX))
    .map((key) => key.slice(BOOKMARK_PREFIX.length))
    .filter((id) => id.length > 0);

  return [...new Set(ids)];
}

// ==========================================
// CHECK INDIVIDUAL HADITH BOOKMARK
// ==========================================

export async function isHadithBookmarked(hadithId: string): Promise<boolean> {
  await pendingWrite;

  const value = await AsyncStorage.getItem(getBookmarkKey(hadithId));

  return value !== null;
}

// ==========================================
// TOGGLE HADITH BOOKMARK
// ==========================================

export function toggleHadithBookmark(hadithId: string): Promise<boolean> {
  if (!hadithId.trim()) {
    return Promise.reject(new Error("Invalid Hadith bookmark ID."));
  }

  const operation = pendingWrite.then(async () => {
    const key = getBookmarkKey(hadithId);

    const existing = await AsyncStorage.getItem(key);

    const isBookmarked = existing === null;

    if (isBookmarked) {
      await AsyncStorage.setItem(key, "1");
    } else {
      await AsyncStorage.removeItem(key);
    }

    notifyBookmarkChange({
      hadithId,
      isBookmarked,
    });

    return isBookmarked;
  });

  pendingWrite = operation.then(
    () => undefined,
    () => undefined,
  );

  return operation;
}
