import { Asset } from "expo-asset";

import { getMushafSource, type MushafFormatId } from "./mushafSources";

type BundledMushaf = {
  manifest: unknown;
  pages: Readonly<Record<number, number>>;
};

type MushafAssetRegistry = Record<MushafFormatId, BundledMushaf>;

function getRegistry(): MushafAssetRegistry | undefined {
  // Metro resolves the optional local asset registry.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const module = require("../../../assets/mushaf-local/mushafAssets.generated");

  return module.MUSHAF_NATIVE_ASSETS;
}

export function hasBundledMushaf(format: MushafFormatId): boolean {
  return Boolean(getRegistry()?.[format]);
}

export function getBundledMushafManifest(format: MushafFormatId): unknown {
  const bundled = getRegistry()?.[format];

  if (!bundled) {
    throw new Error("Bundled Mushaf is not available.");
  }

  return bundled.manifest;
}

export function getBundledMushafPageAsset(
  format: MushafFormatId,
  page: number,
): Asset {
  const source = getMushafSource(format);

  if (!Number.isInteger(page) || page < 1 || page > source.totalPages) {
    throw new Error("Invalid Mushaf page number.");
  }

  const assetModule = getRegistry()?.[format]?.pages[page];

  if (typeof assetModule !== "number") {
    throw new Error(`Missing bundled Mushaf asset: ${format}, page ${page}`);
  }

  return Asset.fromModule(assetModule);
}
