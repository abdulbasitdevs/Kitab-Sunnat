const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");
const fs = require("node:fs");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// SQLite WebAssembly and offline database assets.
for (const extension of ["wasm", "db"]) {
  if (!config.resolver.assetExts.includes(extension)) {
    config.resolver.assetExts.push(extension);
  }
}

// Approved production Quran database.
const productionDatabase = path.resolve(
  __dirname,
  "assets/database/quran-content-v2.db",
);

// Match versioned development-only Quran databases.
const developmentDatabasePattern =
  /(^|[/\\])quran-content(?:-v\d+)?\.dev(?:\.[^/\\]+)?\.db$/i;

// Preserve the existing Expo resolver.
const originalResolver = config.resolver.resolveRequest;

// Protect development-only Quran databases.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  let resolvedModule = moduleName;

  if (moduleName === "../../../assets/mushaf-local/mushafAssets.generated") {
    const registryPath = path.resolve(
      __dirname,
      "assets/mushaf-local/mushafAssets.generated.ts",
    );

    if (!context.dev || !fs.existsSync(registryPath)) {
      return { type: "empty" };
    }
  }

  if (!context.dev && developmentDatabasePattern.test(moduleName)) {
    resolvedModule = productionDatabase;
  }

  const resolver = originalResolver || context.resolveRequest;

  const result = resolver(context, resolvedModule, platform);

  if (!context.dev) {
    const resolvedPaths =
      result.type === "assetFiles"
        ? result.filePaths
        : result.type === "sourceFile"
          ? [result.filePath]
          : [];

    for (const filePath of resolvedPaths) {
      const normalizedPath = filePath.replace(/\\/g, "/");

      if (normalizedPath.includes("/mushaf-local/")) {
        throw new Error(
          "Production bundle blocked: Mushaf redistribution permission pending.",
        );
      }
    }
  }

  return result;
};

// Enable SharedArrayBuffer support for SQLite on web.
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");

    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");

    return middleware(req, res, next);
  };
};

module.exports = config;
