import { useEffect, useState } from "react";

import { getHadithBookmarkIdsByEdition } from "../../database/repositories/hadithRepository";

import {
  getHadithBookmarkIds,
  subscribeHadithBookmarks,
} from "./hadithBookmarksStorage";

// ==========================================
// BOOKMARK STATE TYPES
// ==========================================

type HadithBookmarkState = {
  editionId: string;
  bookmarkIds: string[] | null;
  error: string;
};

// ==========================================
// REUSABLE HADITH BOOKMARKS HOOK
// ==========================================

export function useHadithBookmarks(editionId: string) {
  // ========================================
  // STATE
  // ========================================

  const [state, setState] = useState<HadithBookmarkState | null>(null);

  const [retry, setRetry] = useState(0);

  // ========================================
  // LOAD COLLECTION-SPECIFIC BOOKMARKS
  // ========================================

  useEffect(() => {
    let active = true;

    let requestVersion = 0;

    async function loadBookmarks() {
      const currentVersion = ++requestVersion;

      try {
        const allBookmarkIds = await getHadithBookmarkIds();

        const collectionBookmarkIds = await getHadithBookmarkIdsByEdition(
          editionId,
          allBookmarkIds,
        );

        if (!active || currentVersion !== requestVersion) {
          return;
        }

        setState({
          editionId,
          bookmarkIds: collectionBookmarkIds,
          error: "",
        });
      } catch (cause) {
        if (!active || currentVersion !== requestVersion) {
          return;
        }

        console.error("Hadith collection bookmarks loading failed:", cause);

        setState({
          editionId,
          bookmarkIds: null,
          error: "Unable to load Hadith bookmarks.",
        });
      }
    }

    // ======================================
    // LISTEN FOR BOOKMARK CHANGES
    // ======================================

    const unsubscribe = subscribeHadithBookmarks(() => {
      void loadBookmarks();
    });

    // INITIAL LOAD

    void loadBookmarks();

    // ======================================
    // CLEANUP
    // ======================================

    return () => {
      active = false;

      requestVersion++;

      unsubscribe();
    };
  }, [editionId, retry]);

  // ========================================
  // CURRENT COLLECTION STATE
  // ========================================

  const currentState = state?.editionId === editionId ? state : null;

  const bookmarkIds = currentState?.bookmarkIds ?? null;

  const bookmarkError = currentState?.error ?? "";

  // ========================================
  // BOOKMARK COUNT
  // ========================================

  const bookmarkCount = bookmarkIds?.length ?? 0;

  const hasBookmarks = bookmarkCount > 0;

  const bookmarksLoading = bookmarkIds === null && bookmarkError === "";

  // ========================================
  // RETRY BOOKMARK LOADING
  // ========================================

  const reloadBookmarks = () => {
    setState(null);

    setRetry((previous) => previous + 1);
  };

  // ========================================
  // EXPOSE BOOKMARK STATE
  // ========================================

  return {
    bookmarkIds,
    bookmarkCount,
    hasBookmarks,
    bookmarksLoading,
    bookmarkError,
    reloadBookmarks,
  };
}
