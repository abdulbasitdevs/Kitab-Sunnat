import type { UthmaniTextMeasurer } from "./uthmaniPagination";

// ==========================================
// MEASUREMENT REQUEST TYPES
// ==========================================

export type UthmaniMeasurementRequest = {
  id: number;
  text: string;
  fontSize: number;
};

type PendingMeasurement = {
  id: number;
  resolve: (width: number) => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
};

const MEASUREMENT_TIMEOUT = 10000;
const MAX_CACHE_SIZE = 4096;

// ==========================================
// NATIVE MEASUREMENT CONTROLLER
// ==========================================

export function createUthmaniMeasurementController(
  fontSize: number,
  onRequest: (request: UthmaniMeasurementRequest | null) => void,
) {
  if (!Number.isFinite(fontSize) || fontSize <= 0) {
    throw new Error("Invalid Quran font size.");
  }

  const cache = new Map<string, number>();

  let requestId = 0;
  let disposed = false;
  let pending: PendingMeasurement | null = null;

  // Clear the active measurement request.

  function clearPending() {
    if (pending) {
      clearTimeout(pending.timeout);
      pending = null;
    }
  }

  // Request actual native text measurement.

  const measureText: UthmaniTextMeasurer = async (text) => {
    if (disposed) {
      throw new Error("Quran measurement controller is disposed.");
    }

    const cached = cache.get(text);

    if (cached !== undefined) {
      return cached;
    }

    if (pending) {
      throw new Error("Another Quran measurement is active.");
    }

    const id = ++requestId;

    const width = await new Promise<number>((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (pending?.id !== id) return;

        clearPending();

        onRequest(null);

        reject(new Error("Quran text measurement timed out."));
      }, MEASUREMENT_TIMEOUT);

      pending = {
        id,
        resolve,
        reject,
        timeout,
      };

      try {
        onRequest({
          id,
          text,
          fontSize,
        });
      } catch (error) {
        clearPending();

        reject(error);
      }
    });

    if (disposed) {
      throw new Error("Quran measurement was cancelled.");
    }

    if (cache.size >= MAX_CACHE_SIZE) {
      cache.clear();
    }

    cache.set(text, width);

    return width;
  };

  // Receive the actual native measured width.

  function completeMeasurement(id: number, width: number) {
    if (disposed || !pending || pending.id !== id) {
      return;
    }

    const current = pending;

    clearPending();

    onRequest(null);

    if (!Number.isFinite(width) || width < 0) {
      current.reject(new Error("Invalid native text width."));

      return;
    }

    current.resolve(width);
  }

  // Release resources when the reader closes.

  function dispose() {
    if (disposed) return;

    disposed = true;

    const current = pending;

    clearPending();

    cache.clear();

    current?.reject(new Error("Quran measurement was cancelled."));
  }

  return {
    measureText,
    completeMeasurement,
    dispose,
  };
}
