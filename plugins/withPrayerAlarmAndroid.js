const { withAppBuildGradle } = require("expo/config-plugins");

// ==========================================
// ANDROID CORE LIBRARY DESUGARING
// ==========================================

const DESUGAR_DEPENDENCY = "com.android.tools:desugar_jdk_libs:2.1.5";

function withPrayerAlarmAndroid(config) {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== "groovy") {
      throw new Error("Prayer Alarm requires a Groovy app build.gradle file.");
    }

    let contents = config.modResults.contents;

    // ======================================
    // ENABLE CORE LIBRARY DESUGARING
    // ======================================

    if (!/coreLibraryDesugaringEnabled\s*(?:=\s*)?true\b/.test(contents)) {
      const compileOptionsPattern = /^([ \t]*)compileOptions\s*\{/m;

      if (compileOptionsPattern.test(contents)) {
        contents = contents.replace(
          compileOptionsPattern,
          (match, indent) =>
            `${match}\n${indent}    coreLibraryDesugaringEnabled true`,
        );
      } else {
        const androidPattern = /^android\s*\{/m;

        if (!androidPattern.test(contents)) {
          throw new Error("Android Gradle configuration block was not found.");
        }

        contents = contents.replace(
          androidPattern,
          (match) =>
            `${match}\n` +
            `    compileOptions {\n` +
            `        coreLibraryDesugaringEnabled true\n` +
            `    }\n`,
        );
      }
    }

    // ======================================
    // ADD DESUGARING DEPENDENCY
    // ======================================

    if (!contents.includes(DESUGAR_DEPENDENCY)) {
      const dependenciesPattern = /^dependencies\s*\{/m;

      if (!dependenciesPattern.test(contents)) {
        throw new Error("Android Gradle dependencies block was not found.");
      }

      contents = contents.replace(
        dependenciesPattern,
        (match) =>
          `${match}\n` + `    coreLibraryDesugaring '${DESUGAR_DEPENDENCY}'\n`,
      );
    }

    config.modResults.contents = contents;

    return config;
  });
}

// ==========================================
// EXPORT EXPO CONFIG PLUGIN
// ==========================================

module.exports = withPrayerAlarmAndroid;
