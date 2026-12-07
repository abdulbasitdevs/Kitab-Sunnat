import { useEffect, useState } from "react";

import { createUthmaniTextMeasurer } from "./uthmaniTextMeasurer.web";

import type { UthmaniTextMeasurerState } from "./useUthmaniTextMeasurer";

import type { UthmaniTextMeasurer } from "./uthmaniPagination";

// ==========================================
// MEASUREMENT RESULT
// ==========================================

type MeasurementResult = {
  fontSize: number;
  measureText: UthmaniTextMeasurer | null;
  error: string;
};

// ==========================================
// WEB TEXT MEASUREMENT HOOK
// ==========================================

export function useUthmaniTextMeasurer(
  fontSize: number,
): UthmaniTextMeasurerState {
  const [result, setResult] = useState<MeasurementResult | null>(null);

  const isCurrentResult = result !== null && result.fontSize === fontSize;

  useEffect(() => {
    let active = true;

    async function initializeMeasurement() {
      try {
        const measurer = await createUthmaniTextMeasurer(fontSize);

        if (!active) return;

        setResult({
          fontSize,
          measureText: measurer,
          error: "",
        });
      } catch (cause) {
        if (!active) return;

        if (__DEV__) {
          console.error("Web Quran measurement failed:", cause);
        }

        setResult({
          fontSize,
          measureText: null,
          error: "Unable to initialize Quran text measurement.",
        });
      }
    }

    void initializeMeasurement();

    return () => {
      active = false;
    };
  }, [fontSize]);

  return {
    measureText: isCurrentResult ? result.measureText : null,

    measurementView: null,

    loading: !isCurrentResult,

    error: isCurrentResult ? result.error : "",
  };
}
