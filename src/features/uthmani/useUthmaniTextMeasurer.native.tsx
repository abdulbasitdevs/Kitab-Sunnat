import { useEffect, useState } from "react";

import {
  createUthmaniMeasurementController,
  type UthmaniMeasurementRequest,
} from "./uthmaniMeasurementController";

import {
  NativeTextMeasurement,
  isUthmaniNativeFontReady,
} from "./uthmaniTextMeasurer.native";

import type { UthmaniTextMeasurerState } from "./useUthmaniTextMeasurer";

// ==========================================
// NATIVE MEASUREMENT TYPES
// ==========================================

type MeasurementController = ReturnType<
  typeof createUthmaniMeasurementController
>;

type MeasurementResult = {
  fontSize: number;
  controller: MeasurementController | null;
  error: string;
};

type ActiveRequest = {
  controller: MeasurementController;
  request: UthmaniMeasurementRequest;
};

// ==========================================
// NATIVE TEXT MEASUREMENT HOOK
// ==========================================

export function useUthmaniTextMeasurer(
  fontSize: number,
): UthmaniTextMeasurerState {
  const [result, setResult] = useState<MeasurementResult | null>(null);

  const [activeRequest, setActiveRequest] = useState<ActiveRequest | null>(
    null,
  );

  const isCurrentResult = result !== null && result.fontSize === fontSize;

  const controller = isCurrentResult ? result.controller : null;

  useEffect(() => {
    let active = true;

    let currentController: MeasurementController | null = null;

    async function initializeMeasurement() {
      try {
        const fontReady = await Promise.resolve(isUthmaniNativeFontReady());

        if (!active) return;

        if (!fontReady) {
          setResult({
            fontSize,
            controller: null,
            error: "Amiri Quran font is unavailable.",
          });

          return;
        }

        const createdController = createUthmaniMeasurementController(
          fontSize,
          (request) => {
            if (!active || !currentController) {
              return;
            }

            if (request) {
              setActiveRequest({
                controller: currentController,
                request,
              });
            } else {
              setActiveRequest(null);
            }
          },
        );

        currentController = createdController;

        setActiveRequest(null);

        setResult({
          fontSize,
          controller: createdController,
          error: "",
        });
      } catch (cause) {
        if (!active) return;

        if (__DEV__) {
          console.error("Native Quran measurement failed:", cause);
        }

        setResult({
          fontSize,
          controller: null,
          error: "Unable to initialize Quran text measurement.",
        });
      }
    }

    void initializeMeasurement();

    return () => {
      active = false;

      currentController?.dispose();
    };
  }, [fontSize]);

  const request =
    activeRequest && activeRequest.controller === controller
      ? activeRequest.request
      : null;

  const measurementView =
    request && controller ? (
      <NativeTextMeasurement
        key={`${request.fontSize}:${request.id}`}
        requestId={request.id}
        text={request.text}
        fontSize={request.fontSize}
        onMeasured={(id, width) => {
          controller.completeMeasurement(id, width);
        }}
      />
    ) : null;

  return {
    measureText: controller?.measureText ?? null,

    measurementView,

    loading: !isCurrentResult,

    error: isCurrentResult ? result.error : "",
  };
}
