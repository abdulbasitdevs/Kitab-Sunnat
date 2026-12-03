import { getMushafSource, type MushafFormatId } from "./mushafSources";

import { getMushafPageUri, readMushafManifest } from "./mushafStorage";

export type MushafPage = {
  page: number;
  file: string;
  width: number;
  height: number;
  uri: string;
};

export type MushafManifest = {
  edition: string;
  version: number;
  totalPages: number;
  pages: MushafPage[];
};

const manifestCache = new Map<MushafFormatId, MushafManifest>();

export async function loadMushafManifest(
  format: MushafFormatId,
): Promise<MushafManifest> {
  const cached = manifestCache.get(format);

  if (cached) {
    return cached;
  }

  const source = getMushafSource(format);

  const rawData = await readMushafManifest(format);

  if (typeof rawData !== "object" || rawData === null) {
    throw new Error("Invalid Mushaf manifest.");
  }

  const data = rawData as {
    edition: unknown;
    version: number;
    totalPages: unknown;
    pages: unknown;
  };

  if (
    typeof data.edition !== "string" ||
    !Number.isInteger(data.version) ||
    data.totalPages !== source.totalPages ||
    !Array.isArray(data.pages) ||
    data.pages.length !== source.totalPages
  ) {
    throw new Error("Invalid Mushaf manifest.");
  }

  const pages: MushafPage[] = [];

  for (let index = 0; index < data.pages.length; index++) {
    const item = data.pages[index];
    const page = index + 1;

    if (
      !item ||
      item.page !== page ||
      item.file !== `page-${page}.webp` ||
      !Number.isInteger(item.width) ||
      !Number.isInteger(item.height) ||
      item.width <= 0 ||
      item.height <= 0
    ) {
      throw new Error(`Invalid Mushaf page record: ${page}`);
    }

    pages.push({
      page,
      file: item.file,
      width: item.width,
      height: item.height,
      uri: getMushafPageUri(format, page),
    });
  }

  const manifest: MushafManifest = {
    edition: data.edition,
    version: data.version,
    totalPages: data.totalPages,
    pages,
  };

  manifestCache.set(format, manifest);

  return manifest;
}

export function clearMushafManifestCache(): void {
  manifestCache.clear();
}
