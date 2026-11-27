import { useEffect, useRef, useState } from "react";
import {
  loadSurahBookmarks,
  saveSurahBookmarks,
} from "./surahBookmarksStorage";

export function useSurahBookmarks() {
  const [ids, setIds] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<number[]>([]);
  const mounted = useRef(false);

  useEffect(() => {
    let active = true;
    mounted.current = true;
    loadSurahBookmarks()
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
  }, []);

  const toggle = (id: number) => {
    if (!ready) return;
    const previous = current.current;
    const next = previous.includes(id)
      ? previous.filter((value) => value !== id)
      : [...previous, id];
    current.current = next;
    setIds(next);
    setError("");
    void saveSurahBookmarks(next).catch(() => {
      if (mounted.current)
        setError("Could not save bookmarks. Toggle a bookmark to retry.");
    });
  };

  return { ids, ready, error, toggle };
}
