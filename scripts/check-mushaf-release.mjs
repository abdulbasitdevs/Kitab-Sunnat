import fs from "node:fs";

const restrictedPaths = ["public/mushaf-local", "assets/mushaf-local"];

const existingPaths = restrictedPaths.filter((path) => fs.existsSync(path));

if (existingPaths.length > 0) {
  console.error("Release blocked: Mushaf redistribution permission pending.");

  for (const path of existingPaths) {
    console.error(`Restricted content: ${path}`);
  }

  process.exit(1);
}

console.log("Mushaf release check passed.");
