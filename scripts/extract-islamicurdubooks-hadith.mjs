import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { parseIslamicUrduBooksBukhari } from "./adapters/islamicurdubooks-hadith-parser.mjs";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const EXPECTED_HADITH_COUNT = 7563;

const KNOWN_ALIGNMENT_REVIEW = [2431, 2432];

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

// --------------------------------------------------
// LOCAL HTML DATASET EXTRACTION
// --------------------------------------------------

function extractDataset(inputDirectory, loadHtml, mode) {
  const files = readdirSync(inputDirectory)
    .filter((name) => /^bukhari-hadith-\d+\.html$/.test(name))
    .map((name) => ({
      name,
      number: Number(name.match(/^bukhari-hadith-(\d+)\.html$/)[1]),
    }))
    .sort((a, b) => a.number - b.number);

  assert(files.length > 0, "No Sahih Bukhari HTML files found.");

  const numbers = files.map((file) => file.number);

  assert(
    new Set(numbers).size === numbers.length,
    "Duplicate Hadith numbers detected.",
  );

  assert(
    numbers.every(
      (number) =>
        Number.isInteger(number) &&
        number >= 1 &&
        number <= EXPECTED_HADITH_COUNT,
    ),
    "Invalid Sahih Bukhari Hadith numbers.",
  );

  if (mode === "full") {
    assert(
      files.length === EXPECTED_HADITH_COUNT &&
        numbers.every((number, index) => number === index + 1),
      "Incomplete Sahih Bukhari dataset.",
    );
  }

  const records = [];

  const decoder = new TextDecoder("utf-8", {
    fatal: true,
  });

  for (const file of files) {
    const filePath = join(inputDirectory, file.name);

    const html = decoder.decode(readFileSync(filePath));

    const record = parseIslamicUrduBooksBukhari(html, file.number, loadHtml);

    records.push(record);

    if (mode === "sample") {
      console.log("EXTRACTED:", file.number);
    } else if (records.length % 100 === 0) {
      console.log("PROGRESS:", records.length, "/", EXPECTED_HADITH_COUNT);
    }
  }

  return {
    collection: "sahih_bukhari",
    translator: "مولانا محمد داود راز",
    source: "Islamic Urdu Books",
    developmentOnly: true,
    alignmentReviewRequired: KNOWN_ALIGNMENT_REVIEW.filter((number) =>
      numbers.includes(number),
    ),
    records,
  };
}

// --------------------------------------------------
// COMMAND LINE EXECUTION
// --------------------------------------------------

function main() {
  const [inputDirectory, outputFile, cheerioPath, mode] = process.argv.slice(2);

  assert(
    inputDirectory &&
      outputFile &&
      cheerioPath &&
      ["sample", "full"].includes(mode),
    "Required arguments: input-directory output-json cheerio-path sample|full",
  );

  const require = createRequire(import.meta.url);

  const cheerio = require(resolve(cheerioPath));

  assert(typeof cheerio.load === "function", "Invalid Cheerio installation.");

  const dataset = extractDataset(resolve(inputDirectory), cheerio.load, mode);

  const json = JSON.stringify(dataset, null, 2);

  writeFileSync(resolve(outputFile), json, {
    encoding: "utf8",
    flag: "wx",
  });

  console.log("\nMODE:", mode);
  console.log("TOTAL RECORDS:", dataset.records.length);
  console.log("JSON BYTES:", Buffer.byteLength(json));
  console.log("ALIGNMENT REVIEW:", dataset.alignmentReviewRequired);
  console.log("OUTPUT:", resolve(outputFile));
  console.log("DATASET EXTRACTION COMPLETED");
}

try {
  main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
