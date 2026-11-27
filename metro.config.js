const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// SQLite WebAssembly and offline database assets.
for (const extension of ["wasm", "db"]) {
  if (!config.resolver.assetExts.includes(extension)) {
    config.resolver.assetExts.push(extension);
  }
}

// Production Quran database.
const productionDatabase = path.resolve(
  __dirname,
  "assets/database/quran-content-v2.db",
);

// Preserve the existing Expo resolver.
const originalResolver = config.resolver.resolveRequest;

// Protect development-only Quran database.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  let resolvedModule = moduleName;

  if (!context.dev && /(^|[/\\])quran-content-v3\.dev\.db$/.test(moduleName)) {
    resolvedModule = productionDatabase;
  }

  const resolver = originalResolver || context.resolveRequest;

  return resolver(context, resolvedModule, platform);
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
