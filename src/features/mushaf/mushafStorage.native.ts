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

  return (manifest.exists && manifest.size > 0) || hasBundledMushaf(format);
}

async function readInstalledManifest(
  format: MushafFormatId,
): Promise<unknown | null> {
  const source = getMushafSource(format);
  const directory = getMushafDirectory(format);
  const file = new File(directory, "manifest.json");

  if (!file.exists || file.size <= 0) {
    return null;
  }

  try {
    const manifest = JSON.parse(await file.text());

    if (
      !manifest ||
      typeof manifest.edition !== "string" ||
      !Number.isInteger(manifest.version) ||
      manifest.totalPages !== source.totalPages ||
      !Array.isArray(manifest.pages) ||
      manifest.pages.length !== source.totalPages
    ) {
      return null;
    }

    if (hasBundledMushaf(format)) {
      const bundledManifest = getBundledMushafManifest(format);

      if (JSON.stringify(manifest) !== JSON.stringify(bundledManifest)) {
        return null;
      }
    }

    for (let page = 1; page <= source.totalPages; page++) {
      const entry = manifest.pages[page - 1];

      if (
        !entry ||
        entry.page !== page ||
        entry.file !== `page-${page}.webp` ||
        !Number.isInteger(entry.width) ||
        entry.width <= 0 ||
        !Number.isInteger(entry.height) ||
        entry.height <= 0
      ) {
        return null;
      }

      const pageFile = new File(directory, `page-${page}.webp`);

      if (!pageFile.exists || pageFile.size <= 0) {
        return null;
      }
    }

    return manifest;
  } catch {
    return null;
  }
}

export async function readMushafManifest(
  format: MushafFormatId,
): Promise<unknown> {
  const pending = pendingInstallations.get(format);

  if (pending) {
    await pending;
  }

  const installedManifest = await readInstalledManifest(format);

  if (installedManifest !== null) {
    return installedManifest;
  }

  await installBundledMushaf(format);

  const verifiedManifest = await readInstalledManifest(format);

  if (verifiedManifest === null) {
    throw new Error("Mushaf content pack installation is incomplete.");
  }

  return verifiedManifest;
}

async function performBundledMushafInstallation(
  format: MushafFormatId,
): Promise<void> {
  const source = getMushafSource(format);
  const directory = getMushafDirectory(format);

  const manifestFile = new File(directory, "manifest.json");
  const temporaryManifest = new File(directory, "manifest.tmp.json");

  if ((await readInstalledManifest(format)) !== null) {
    return;
  }

  if (!hasBundledMushaf(format)) {
    throw new Error("Bundled Mushaf is not available.");
  }

  directory.create({
    intermediates: true,
    idempotent: true,
  });

  if (manifestFile.exists) {
    manifestFile.delete();
  }

  if (temporaryManifest.exists) {
    temporaryManifest.delete();
  }

  for (let page = 1; page <= source.totalPages; page++) {
    const asset = getBundledMushafPageAsset(format, page);

    await asset.downloadAsync();

    if (!asset.localUri) {
      throw new Error(`Unable to load Mushaf page ${page}.`);
    }

    const sourceFile = new File(asset.localUri);

    const destinationFile = new File(directory, `page-${page}.webp`);

    if (!sourceFile.exists || sourceFile.size <= 0) {
      throw new Error(`Invalid bundled Mushaf page ${page}.`);
    }

    if (destinationFile.exists) {
      destinationFile.delete();
    }

    await sourceFile.copy(destinationFile);

    if (!destinationFile.exists || destinationFile.size !== sourceFile.size) {
      throw new Error(`Unable to install Mushaf page ${page}.`);
    }
  }

  const manifest = getBundledMushafManifest(format);

  temporaryManifest.create();

  await temporaryManifest.write(JSON.stringify(manifest));

  await temporaryManifest.move(manifestFile);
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
