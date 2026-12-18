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

  const current = useRef<number[]>([]);
  const mounted = useRef(false);

  // ==========================================
  // LOAD SAVED PARAH BOOKMARKS
  // ==========================================

  useEffect(() => {
    let active = true;
    mounted.current = true;

    setReady(false);
    setError("");

    loadParahBookmarks(mode)
      .then((saved) => {
        if (!active) return;

        current.current = saved;
        setIds(saved);
        setReady(true);
      })
      .catch(() => {
        if (active) {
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
    if (!ready) return;

    if (!Number.isInteger(id) || id < 1 || id > 30) {
      return;
    }

    const previous = current.current;

    const next = previous.includes(id)
      ? previous.filter((value) => value !== id)
      : [...previous, id];

    current.current = next;
    setIds(next);
    setError("");

    void saveParahBookmarks(next, mode).catch(() => {
      if (mounted.current) {
        setError("Could not save Parah bookmarks. Toggle a bookmark to retry.");
      }
    });
  };

  return {
    ids,
    ready,
    error,
    toggle,
  };
}
