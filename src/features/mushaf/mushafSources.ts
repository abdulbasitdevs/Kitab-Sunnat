export type MushafFormatId = "indopak-15" | "indopak-16";

export type MushafSource = {
  id: MushafFormatId;
  title: string;
  publisher: string;
  totalPages: number;
  linesPerPage: number;
  imageFormat: "webp";
  webAssetPath: string;
  available: boolean;
  deliveryType: "built-in" | "downloadable";
};

export const MUSHAF_SOURCES: Record<MushafFormatId, MushafSource> = {
  "indopak-15": {
    id: "indopak-15",
    title: "15-Line Quran",
    publisher: "KFGQPC",
    totalPages: 610,
    linesPerPage: 15,
    imageFormat: "webp",
    webAssetPath: "/mushaf-local/15-line",
    available: true,
    deliveryType: "built-in",
  },

  "indopak-16": {
    id: "indopak-16",
    title: "16-Line Quran",
    publisher: "Darussalam",
    totalPages: 548,
    linesPerPage: 16,
    imageFormat: "webp",
    webAssetPath: "/mushaf-local/16-line",
    available: true,
    deliveryType: "built-in",
  },
};

export function getMushafSource(id: MushafFormatId): MushafSource {
  return MUSHAF_SOURCES[id];
}
