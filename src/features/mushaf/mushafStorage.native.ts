import { Directory, File, Paths } from "expo-file-system";
import {
  getBundledMushafManifest,
  getBundledMushafPageAsset,
  hasBundledMushaf,
} from "./mushafBundledAssets.native";
import { getMushafSource, type MushafFormatId } from "./mushafSources";
const pendingInstallations = new Map<MushafFormatId, Promise<void>>();

function getMushafDirectory(format: MushafFormatId): Directory {
  return new Directory(Paths.document, "content-packs", "mushaf", format);
}

export function getMushafManifestUri(format: MushafFormatId): string {
  return new File(getMushafDirectory(format), "manifest.json").uri;
}

export function getMushafPageUri(format: MushafFormatId, page: number): string {
  const source = getMushafSource(format);

  if (!Number.isInteger(page) || page < 1 || page > source.totalPages) {
    throw new Error("Invalid Mushaf page number.");
  }

  return new File(getMushafDirectory(format), `page-${page}.webp`).uri;
}

export function isMushafStorageAvailable(format: MushafFormatId): boolean {
  const source = getMushafSource(format);

  if (!source.available) {
    return false;
  }

  const manifest = new File(getMushafDirectory(format), "manifest.json");
  return manifest.exists || hasBundledMushaf(format);
}
export async function readMushafManifest(
  format: MushafFormatId,
): Promise<unknown> {
  const file = new File(getMushafManifestUri(format));

  if (!file.exists || file.size <= 0) {
    await installBundledMushaf(format);
  }

  if (!file.exists || file.size <= 0) {
    throw new Error("Mushaf content pack is not installed.");
  }

  return JSON.parse(await file.text());
}
async function performBundledMushafInstallation(
  format: MushafFormatId,
): Promise<void> {
  const source = getMushafSource(format);
  const directory = getMushafDirectory(format);
  const manifestFile = new File(directory, "manifest.json");

  if (manifestFile.exists && manifestFile.size > 0) {
    return;
  }

  if (manifestFile.exists) {
    manifestFile.delete();
  }
  if (!hasBundledMushaf(format)) {
    throw new Error("Bundled Mushaf is not available.");
  }

  directory.create({
    intermediates: true,
    idempotent: true,
  });

  for (let page = 1; page <= source.totalPages; page++) {
    const asset = getBundledMushafPageAsset(format, page);

    await asset.downloadAsync();

    if (!asset.localUri) {
      throw new Error(`Unable to load Mushaf page ${page}.`);
    }

    const sourceFile = new File(asset.localUri);
    const destinationFile = new File(directory, `page-${page}.webp`);

    if (destinationFile.exists) {
      destinationFile.delete();
    }

    sourceFile.copy(destinationFile);

    if (!destinationFile.exists || destinationFile.size <= 0) {
      throw new Error(`Unable to install Mushaf page ${page}.`);
    }
  }

  const manifest = getBundledMushafManifest(format);

  await manifestFile.write(JSON.stringify(manifest));
}
export function installBundledMushaf(format: MushafFormatId): Promise<void> {
  const pending = pendingInstallations.get(format);

  if (pending) {
    return pending;
  }

  const installation = performBundledMushafInstallation(format).finally(() => {
    pendingInstallations.delete(format);
  });

  pendingInstallations.set(format, installation);

  return installation;
}
