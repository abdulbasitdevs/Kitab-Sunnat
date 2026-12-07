import { useEffect, useState } from "react";

import type { QuranAyah } from "../../database/repositories/quranRepository";

import type { UthmaniTextMeasurer } from "./uthmaniPagination";

import {
  buildUthmaniPageLayout,
  type UthmaniLayoutPage,
} from "./uthmaniPageLayout";

// ==========================================
// PAGINATION OPTIONS
// ==========================================

type PaginationOptions = {
  ayahs: readonly QuranAyah[];
  bismillah: string;
  availableWidth: number;
  measureText: UthmaniTextMeasurer | null;
};

type PaginationState = {
  pages: UthmaniLayoutPage[];
  loading: boolean;
  error: string;
};

type PaginationResult = PaginationOptions & {
  pages: UthmaniLayoutPage[];
  error: string;
};

const EMPTY_PAGES: UthmaniLayoutPage[] = [];

// ==========================================
// SHARED PAGINATION HOOK
// ==========================================

export function useUthmaniPagination({
  ayahs,
  bismillah,
  availableWidth,
  measureText,
}: PaginationOptions): PaginationState {
  const [result, setResult] = useState<PaginationResult | null>(null);

  const isCurrentResult =
    result !== null &&
    result.ayahs === ayahs &&
    result.bismillah === bismillah &&
    result.availableWidth === availableWidth &&
    result.measureText === measureText;

  useEffect(() => {
    let active = true;

    if (
      ayahs.length === 0 ||
      !measureText ||
      !Number.isFinite(availableWidth) ||
      availableWidth <= 0
    ) {
      return;
    }

    const currentMeasurer = measureText;

    async function paginate() {
      try {
        const generatedPages = await buildUthmaniPageLayout(
          ayahs,
          bismillah,
          availableWidth,
          async (text) => {
            if (!active) {
              throw new Error("Quran pagination cancelled.");
            }

            return currentMeasurer(text);
          },
        );

        if (!active) return;

        if (generatedPages.length === 0) {
          throw new Error("No Quran pages were generated.");
        }

        setResult({
          ayahs,
          bismillah,
          availableWidth,
          measureText: currentMeasurer,
          pages: generatedPages,
          error: "",
        });
      } catch (cause) {
        if (!active) return;

        if (__DEV__) {
          console.error("Uthmani pagination failed:", cause);
        }

        setResult({
          ayahs,
          bismillah,
          availableWidth,
          measureText: currentMeasurer,
          pages: EMPTY_PAGES,
          error: "Unable to prepare Quran pages.",
        });
      }
    }

    void paginate();

    return () => {
      active = false;
    };
  }, [ayahs, bismillah, availableWidth, measureText]);

  return {
    pages: isCurrentResult ? result.pages : EMPTY_PAGES,

    loading: !isCurrentResult,

    error: isCurrentResult ? result.error : "",
  };
}
