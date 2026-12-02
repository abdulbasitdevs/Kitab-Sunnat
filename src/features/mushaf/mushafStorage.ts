import { Platform } from "react-native";

import { getMushafSource, type MushafFormatId } from "./mushafSources";

export function getMushafManifestUri(format: MushafFormatId): string {
  const source = getMushafSource(format);

  if (Platform.OS === "web" && __DEV__) {
    return `${source.webAssetPath}/manifest.json`;
  }

  throw new Error(
    "Offline Mushaf storage is not configured for this platform.",
  );
}

export function getMushafPageUri(format: MushafFormatId, page: number): string {
  const source = getMushafSource(format);

  if (!Number.isInteger(page) || page < 1 || page > source.totalPages) {
    throw new Error("Invalid Mushaf page number.");
  }

  if (Platform.OS === "web" && __DEV__) {
    return `${source.webAssetPath}/page-${page}.webp`;
  }

  throw new Error(
    "Offline Mushaf storage is not configured for this platform.",
  );
}

export function isMushafStorageAvailable(format: MushafFormatId): boolean {
  const source = getMushafSource(format);

  return source.available && Platform.OS === "web" && __DEV__;
}
