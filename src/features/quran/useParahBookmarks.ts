import { useEffect, useRef, useState } from "react";

import {
  loadParahBookmarks,
  saveParahBookmarks,
} from "./parahBookmarksStorage";

import type { QuranBookmarkMode } from "./surahBookmarksStorage";

// ==========================================
// PARAH BOOKMARKS HOOK
// ==========================================

export function useParahBookmarks(mode: QuranBookmarkMode = "translation") {
  const [ids, setIds] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [loadedMode, setLoadedMode] = useState<QuranBookmarkMode | null>(null);

  const current = useRef<number[]>([]);
  const mounted = useRef(false);
  const loadRevision = useRef(0);

  const isReady = ready && loadedMode === mode;

  // ==========================================
  // LOAD SAVED PARAH BOOKMARKS
  // ==========================================

  useEffect(() => {
    let active = true;
    mounted.current = true;

    const revision = ++loadRevision.current;

    void Promise.resolve()
      .then(async () => {
        if (!active) return;

        setReady(false);
        setError("");
        setLoadedMode(mode);

        const saved = await loadParahBookmarks(mode);

        if (!active || revision !== loadRevision.current) return;

        current.current = saved;
        setIds(saved);
        setReady(true);
      })
      .catch(() => {
        if (active && revision === loadRevision.current) {
          setError(
            "Could not load Parah bookmarks. Reopen the Quran screen to retry.",
          );
        }
      });

    return () => {
      active = false;
      mounted.current = false;
    };
  }, [mode]);

  // ==========================================
  // ADD OR REMOVE PARAH BOOKMARK
  // ==========================================

  const toggle = (id: number) => {
    if (!isReady) return;

    if (!Number.isInteger(id) || id < 1 || id > 30) {
      return;
    }

    const revision = loadRevision.current;
    const previous = current.current;

    const next = previous.includes(id)
      ? previous.filter((value) => value !== id)
      : [...previous, id];

    current.current = next;
    setIds(next);
    setError("");

    void saveParahBookmarks(next, mode).catch(() => {
      if (mounted.current && revision === loadRevision.current) {
        setError("Could not save Parah bookmarks. Toggle a bookmark to retry.");
      }
    });
  };

  return {
    ids: loadedMode === mode ? ids : [],
    ready: isReady,
    error: loadedMode === mode ? error : "",
    toggle,
  };
}
