import type { ReactNode } from "react";

import type { UthmaniTextMeasurer } from "./uthmaniPagination";

// ==========================================
// SHARED MEASUREMENT HOOK INTERFACE
// ==========================================

export type UthmaniTextMeasurerState = {
  measureText: UthmaniTextMeasurer | null;
  measurementView: ReactNode;
  loading: boolean;
  error: string;
};

// ==========================================
// UNSUPPORTED PLATFORM FALLBACK
// ==========================================

export function useUthmaniTextMeasurer(
  fontSize: number,
): UthmaniTextMeasurerState {
  return {
    measureText: null,
    measurementView: null,
    loading: false,
    error:
      !Number.isFinite(fontSize) || fontSize <= 0
        ? "Invalid Quran font size."
        : "Quran text measurement is unavailable.",
  };
}
