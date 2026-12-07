import { AppFonts } from "../../constants/theme";

// ==========================================
// ARABIC TEXT MEASUREMENT
// ==========================================

export async function createUthmaniTextMeasurer(
  fontSize: number,
): Promise<(text: string) => number> {
  if (!Number.isFinite(fontSize) || fontSize <= 0) {
    throw new Error("Invalid Quran font size.");
  }

  const font = `${fontSize}px "${AppFonts.quran}"`;

  // Wait for the actual Quran font.

  const loadedFonts = await document.fonts.load(font);

  await document.fonts.ready;

  if (loadedFonts.length === 0) {
    throw new Error("Amiri Quran font could not be loaded.");
  }

  const canvas = document.createElement("canvas");

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Arabic text measurement is unavailable.");
  }

  context.font = font;
  context.direction = "rtl";
  context.textAlign = "right";

  const cache = new Map<string, number>();

  return (text: string): number => {
    const cached = cache.get(text);

    if (cached !== undefined) {
      return cached;
    }

    const metrics = context.measureText(text);

    const width = Math.max(
      metrics.width,
      metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight,
    );

    if (cache.size >= 4096) {
      cache.clear();
    }

    cache.set(text, width);

    return width;
  };
}
