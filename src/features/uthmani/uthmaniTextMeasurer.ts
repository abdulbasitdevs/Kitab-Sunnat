import type { UthmaniTextMeasurer } from "./uthmaniPagination";

export async function createUthmaniTextMeasurer(
  fontSize: number,
): Promise<UthmaniTextMeasurer> {
  if (!Number.isFinite(fontSize) || fontSize <= 0) {
    throw new Error("Invalid Quran font size.");
  }

  throw new Error("Platform-specific Quran text measurement is unavailable.");
}
