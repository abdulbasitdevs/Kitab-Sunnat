import { useEffect, useRef, useState } from "react";
import {
  loadSurahBookmarks,
  saveSurahBookmarks,
  type QuranBookmarkMode,
} from "./surahBookmarksStorage";

export function useSurahBookmarks(mode: QuranBookmarkMode = "translation") {
  const [ids, setIds] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<number[]>([]);
  const mounted = useRef(false);

  useEffect(() => {
    let active = true;
    mounted.current = true;
    loadSurahBookmarks(mode)
      .then((saved) => {
        if (!active) return;
        current.current = saved;
        setIds(saved);
        setReady(true);
      })
      .catch(() => {
        if (active)
          setError(
            "Could not load bookmarks. Reopen the Quran screen to retry.",
          );
      });
    return () => {
      active = false;
      mounted.current = false;
    };
  }, [mode]);

  const toggle = (id: number) => {
    if (!ready) return;
    const previous = current.current;
    const next = previous.includes(id)
      ? previous.filter((value) => value !== id)
      : [...previous, id];
    current.current = next;
    setIds(next);
    setError("");
    void saveSurahBookmarks(next, mode).catch(() => {
      if (mounted.current)
        setError("Could not save bookmarks. Toggle a bookmark to retry.");
    });
  };

  return { ids, ready, error, toggle };
}
