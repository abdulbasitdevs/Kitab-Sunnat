import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

const outputFile = path.join(
  root,
  "assets/mushaf-local/mushafAssets.generated.ts",
);

const formats = [
  {
    id: "indopak-15",
    folder: "15-line",
    totalPages: 610,
  },
  {
    id: "indopak-16",
    folder: "16-line",
    totalPages: 548,
  },
];

const lines = [
  "// Automatically generated file.",
  "// Do not edit manually.",
  "",
  "export const MUSHAF_NATIVE_ASSETS = {",
];

let totalImages = 0;

for (const format of formats) {
  const directory = path.join(root, "assets/mushaf-local", format.folder);

  const manifestPath = path.join(directory, "manifest.json");

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  if (
    typeof manifest.edition !== "string" ||
    !Number.isInteger(manifest.version) ||
    manifest.totalPages !== format.totalPages ||
    !Array.isArray(manifest.pages) ||
    manifest.pages.length !== format.totalPages
  ) {
    throw new Error(`Invalid manifest: ${format.id}`);
  }

  lines.push(`  "${format.id}": {`);

  lines.push(`    manifest: require("./${format.folder}/manifest.json"),`);

  lines.push("    pages: {");

  for (let page = 1; page <= format.totalPages; page++) {
    const item = manifest.pages[page - 1];
    const filename = `page-${page}.webp`;
    const imagePath = path.join(directory, filename);

    if (
      !item ||
      item.page !== page ||
      item.file !== filename ||
      !Number.isInteger(item.width) ||
      !Number.isInteger(item.height) ||
      item.width <= 0 ||
      item.height <= 0
    ) {
      throw new Error(`Invalid page record: ${format.id}, page ${page}`);
    }

    if (
      !fs.existsSync(imagePath) ||
      !fs.statSync(imagePath).isFile() ||
      fs.statSync(imagePath).size <= 0
    ) {
      throw new Error(`Missing or empty image: ${imagePath}`);
    }

    lines.push(`      ${page}: require("./${format.folder}/${filename}"),`);

    totalImages++;
  }

  lines.push("    },");
  lines.push("  },");

  console.log(`${format.id}: ${format.totalPages} pages verified.`);
}

lines.push("} as const;");
lines.push("");

fs.writeFileSync(outputFile, lines.join("\n"), "utf8");

console.log("");
console.log(`Total images: ${totalImages}`);
console.log("Mushaf asset registry generated successfully.");
console.log(outputFile);
