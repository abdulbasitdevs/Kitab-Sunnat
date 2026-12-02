import fs from "node:fs";
if (fs.existsSync("public/mushaf-local")) {
  console.error("Release blocked: Mushaf redistribution permission pending.");
  process.exit(1);
}
console.log("Mushaf release check passed.");
