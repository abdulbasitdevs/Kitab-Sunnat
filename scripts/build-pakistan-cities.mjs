import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ==========================================
// PROJECT PATHS
// ==========================================

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));

const projectRoot = path.resolve(scriptDirectory, "..");

const manifestPath = path.join(scriptDirectory, "pakistan-cities-sources.json");

const outputDirectory = path.join(projectRoot, "src", "data", "prayer");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function ensure(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function normalizeName(value) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function createCityId(name) {
  return "pk-" + normalizeName(name).replace(/\s+/g, "-");
}

// ==========================================
// ADDITIONAL SEARCH ALIASES
// ==========================================

const SEARCH_ALIASES = {
  Karachi: ["Karachi City"],
  Nawabshah: ["Shaheed Benazirabad"],
  Khairpur: ["Khairpur Mirs"],
  Umarkot: ["Umerkot"],
  Shahdadkot: ["Shahdad Kot"],
  Jhang: ["Jhang Sadr"],
  Sheikhupura: ["Shekhupura"],
  Sadiqabad: ["Saddiqabad"],
  "Rahim Yar Khan": ["RYK"],
  "Dera Ghazi Khan": ["DG Khan"],
  "Dera Ismail Khan": ["DI Khan"],
  Mingora: ["Swat"],
  Nowshera: ["Nowshera Kalan"],
  Batkhela: ["Bat Khela"],
  Mirpur: ["New Mirpur City"],
  Pallandri: ["Palandri", "Plandri"],
  Astore: ["Astor"],
  Gahkuch: ["Ghakuch"],
  Karimabad: ["Baltit"],
  Nagar: ["Nagir"],
  Tolti: ["Tolti Kharmang"],
  Khaplu: ["Khapalu"],
};

// ==========================================
// MAIN DATASET BUILDER
// ==========================================

function buildPakistanCities() {
  const sourcePath = process.argv[2];

  ensure(sourcePath, "Please provide the original GeoNames PK.txt path.");

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  ensure(manifest.schemaVersion === 1, "Unsupported manifest schema.");

  ensure(fs.existsSync(sourcePath), "Original GeoNames source file not found.");

  // ========================================
  // VERIFY ORIGINAL SOURCE
  // ========================================

  const sourceBuffer = fs.readFileSync(sourcePath);

  const sourceHash = sha256(sourceBuffer);

  ensure(
    sourceHash === manifest.source.sha256,
    "GeoNames source SHA-256 mismatch.",
  );

  console.log("Source SHA-256: PASS");

  const sourceText = new TextDecoder("utf-8", { fatal: true }).decode(
    sourceBuffer,
  );

  const rows = sourceText
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => line.split("\t"));

  console.log("Original source records:", rows.length);

  // ========================================
  // INDEX GEONAMES RECORDS
  // ========================================

  const selectedIds = new Set(
    manifest.regions.flatMap((region) =>
      region.cities.map(([id]) => String(id)),
    ),
  );

  const sourceRecords = new Map();

  for (const row of rows) {
    if (!selectedIds.has(row[0])) {
      continue;
    }

    ensure(!sourceRecords.has(row[0]), `Duplicate source record: ${row[0]}`);

    sourceRecords.set(row[0], row);
  }

  // ========================================
  // EXTRACT VERIFIED CITIES
  // ========================================

  const cities = [];

  const usedCityIds = new Set();

  const usedGeonameIds = new Set();

  const regionCounts = {};

  for (const region of manifest.regions) {
    ensure(
      region.cities.length === region.expectedCount,
      `Invalid city count: ${region.name}`,
    );

    let count = 0;

    for (const [geonameId, displayName] of region.cities) {
      const row = sourceRecords.get(String(geonameId));

      ensure(row, `Missing city record: ${displayName}`);

      ensure(row.length === 19, `Invalid source record: ${displayName}`);

      ensure(row[6] === "P", `Not a populated place: ${displayName}`);

      ensure(
        row[8] === manifest.countryCode,
        `Country mismatch: ${displayName}`,
      );

      ensure(row[10] === region.code, `Region mismatch: ${displayName}`);

      ensure(
        row[17] === manifest.timeZone,
        `Timezone mismatch: ${displayName}`,
      );

      const latitude = Number(row[4]);

      const longitude = Number(row[5]);

      ensure(
        row[4].trim() !== "" &&
          Number.isFinite(latitude) &&
          latitude >= -90 &&
          latitude <= 90,
        `Invalid latitude: ${displayName}`,
      );

      ensure(
        row[5].trim() !== "" &&
          Number.isFinite(longitude) &&
          longitude >= -180 &&
          longitude <= 180,
        `Invalid longitude: ${displayName}`,
      );

      const id = createCityId(displayName);

      ensure(!usedCityIds.has(id), `Duplicate city ID: ${id}`);

      ensure(
        !usedGeonameIds.has(geonameId),
        `Duplicate GeoNames ID: ${geonameId}`,
      );

      usedCityIds.add(id);

      usedGeonameIds.add(geonameId);

      // ====================================
      // PRESERVE SEARCH ALIASES
      // ====================================

      const aliases = [];

      const usedNames = new Set([normalizeName(displayName)]);

      const candidates = [
        row[1],
        row[2],
        ...(SEARCH_ALIASES[displayName] ?? []),
      ];

      for (const candidate of candidates) {
        const normalized = normalizeName(candidate);

        if (normalized && !usedNames.has(normalized)) {
          aliases.push(candidate);

          usedNames.add(normalized);
        }
      }

      cities.push({
        id,

        geonameId,

        city: displayName,

        country: manifest.country,

        region: region.name,

        latitude,

        longitude,

        timeZone: row[17],

        aliases,
      });

      count++;
    }

    regionCounts[region.name] = count;

    console.log(`${region.name}: ${count}/${region.expectedCount} PASS`);
  }

  // ========================================
  // FINAL DATASET VALIDATION
  // ========================================

  ensure(
    cities.length === manifest.expectedCityCount,
    "Final city count mismatch.",
  );

  ensure(usedCityIds.size === cities.length, "City IDs are not unique.");

  ensure(usedGeonameIds.size === cities.length, "GeoNames IDs are not unique.");

  ensure(cities[0]?.city === "Karachi", "Karachi must be the first city.");

  ensure(cities.at(-1)?.city === "Khaplu", "Khaplu must be the last city.");

  ensure(
    cities.some((city) => city.id === manifest.defaultCityId),
    "Default city is missing.",
  );

  // ========================================
  // GENERATE PERMANENT JSON
  // ========================================

  const datasetJson = JSON.stringify(cities, null, 2) + "\n";

  const datasetBuffer = Buffer.from(datasetJson, "utf8");

  const metadata = {
    schemaVersion: manifest.schemaVersion,

    contentRevision: manifest.contentRevision,

    source: manifest.source,

    cityCount: cities.length,

    country: manifest.country,

    timeZone: manifest.timeZone,

    defaultCityId: manifest.defaultCityId,

    regionCounts,

    datasetSha256: sha256(datasetBuffer),

    datasetBytes: datasetBuffer.length,

    attribution:
      "Geographical data derived from GeoNames (geonames.org). City selection, display names and search aliases adapted for Kitab-Sunnat.",
  };

  fs.mkdirSync(outputDirectory, {
    recursive: true,
  });

  fs.writeFileSync(
    path.join(outputDirectory, "pakistanCities.json"),
    datasetBuffer,
  );

  fs.writeFileSync(
    path.join(outputDirectory, "pakistanCities.metadata.json"),
    JSON.stringify(metadata, null, 2) + "\n",
    "utf8",
  );

  // ========================================
  // FINAL BUILD REPORT
  // ========================================

  console.log("\nDATASET BUILD SUCCESSFUL");

  console.log("Total cities:", cities.length);

  console.log("Unique city IDs:", usedCityIds.size);

  console.log("Unique GeoNames IDs:", usedGeonameIds.size);

  console.log("First city:", cities[0].city);

  console.log("Last city:", cities.at(-1).city);

  console.log("Default city:", manifest.defaultCityId);

  console.log("Dataset size:", (datasetBuffer.length / 1024).toFixed(2), "KiB");

  console.log("Dataset SHA-256:", metadata.datasetSha256);

  console.log("Output directory:", outputDirectory);
}

// ==========================================
// EXECUTE BUILD
// ==========================================

try {
  buildPakistanCities();
} catch (error) {
  console.error(
    "\nDATASET BUILD FAILED:",
    error instanceof Error ? error.message : String(error),
  );

  process.exitCode = 1;
}
