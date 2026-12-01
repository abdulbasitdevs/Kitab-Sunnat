import { StyleSheet } from "react-native";

import { BrandColors } from "../../constants/theme";

import {
  DEFAULT_READER_APPEARANCE,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "./readerAppearance";

// ==========================================
// DYNAMIC QURAN READER STYLES
// ==========================================

export function createQuranReaderStyles(
  appearance: ReaderAppearance = DEFAULT_READER_APPEARANCE,
) {
  const colors = getReaderAppearanceColors(appearance);

  const isLight = appearance === "light";

  return StyleSheet.create({
    // ========================================
    // MAIN SCREEN
    // ========================================

    safeArea: {
      flex: 1,

      backgroundColor: colors.headerBackground,
    },

    container: {
      flex: 1,

      backgroundColor: colors.background,
    },

    header: {
      backgroundColor: colors.headerBackground,

      paddingHorizontal: 16,
      paddingVertical: 12,
    },

    // ========================================
    // QURAN READING LIST
    // ========================================

    list: {
      flex: 1,
    },

    listContent: {
      padding: 16,
      paddingBottom: 30,
    },

    // ========================================
    // SURAH AND PARAH INFORMATION
    // ========================================

    surahInfoCard: {
      backgroundColor: colors.headerBackground,

      borderRadius: 16,

      padding: 24,
      marginBottom: 20,

      alignItems: "center",

      borderWidth: 1,

      borderColor: isLight ? BrandColors.gold : colors.headerAccent,
    },

    surahArabic: {
      fontFamily: "AmiriQuran_400Regular",

      fontSize: 36,
      lineHeight: 65,

      color: colors.headerAccent,

      textAlign: "center",
      writingDirection: "rtl",
    },

    surahEnglish: {
      fontSize: 22,
      fontWeight: "700",

      color: colors.headerText,

      marginTop: 4,

      textAlign: "center",
    },

    surahMeaning: {
      fontSize: 14,

      color: colors.headerAccent,

      marginTop: 6,

      textAlign: "center",
    },

    surahMeta: {
      fontSize: 13,

      color: colors.headerText,

      marginTop: 14,

      textAlign: "center",
    },

    parahRange: {
      fontSize: 13,

      color: colors.headerAccent,

      textAlign: "center",

      marginTop: 10,

      lineHeight: 22,
    },

    // ========================================
    // SURAH DIVIDER INSIDE PARAH
    // ========================================

    surahDivider: {
      backgroundColor: isLight ? BrandColors.lightGreen : colors.surface,

      borderWidth: 1,

      borderColor: colors.border,

      borderRadius: 12,

      padding: 18,

      marginBottom: 12,
      marginTop: 8,

      alignItems: "center",
    },

    surahDividerArabic: {
      fontFamily: "AmiriQuran_400Regular",

      fontSize: 28,
      lineHeight: 50,

      color: colors.primary,

      textAlign: "center",
      writingDirection: "rtl",
    },

    surahDividerEnglish: {
      fontSize: 15,
      fontWeight: "600",

      color: colors.primary,

      textAlign: "center",
    },

    // ========================================
    // LOADING AND ERROR STATES
    // ========================================

    centerState: {
      flex: 1,

      alignItems: "center",
      justifyContent: "center",

      padding: 24,

      gap: 12,
    },

    loadingText: {
      fontSize: 14,

      color: colors.muted,

      textAlign: "center",
    },

    errorTitle: {
      fontSize: 20,
      fontWeight: "700",

      color: isLight ? BrandColors.error : colors.error,

      textAlign: "center",
    },

    errorText: {
      fontSize: 14,

      color: colors.muted,

      textAlign: "center",

      lineHeight: 22,
    },

    // ========================================
    // RETRY BUTTON
    // ========================================

    retryButton: {
      backgroundColor: isLight ? BrandColors.primary : colors.badgeBackground,

      paddingHorizontal: 24,
      paddingVertical: 12,

      borderRadius: 10,

      marginTop: 8,
    },

    retryButtonText: {
      color: isLight ? BrandColors.white : colors.badgeText,

      fontSize: 14,
      fontWeight: "600",
    },

    // ========================================
    // SOURCES AND CREDITS
    // ========================================

    sourceContainer: {
      paddingVertical: 20,
      paddingHorizontal: 10,

      alignItems: "center",
    },

    sourceLink: {
      fontSize: 12,

      color: colors.primary,

      textDecorationLine: "underline",

      marginTop: 6,
    },
  });
}

// ==========================================
// PRE-CREATED APPEARANCE STYLES
// ==========================================

// Create each stylesheet only once.
// Reuse styles whenever appearance changes.

const appearanceStyles = {
  light: createQuranReaderStyles("light"),

  sepia: createQuranReaderStyles("sepia"),

  dark: createQuranReaderStyles("dark"),
};

// ==========================================
// GET QURAN READER STYLES
// ==========================================

export function getQuranReaderStyles(
  appearance: ReaderAppearance = DEFAULT_READER_APPEARANCE,
) {
  return appearanceStyles[appearance] ?? appearanceStyles.light;
}

// ==========================================
// DEFAULT LIGHT STYLES
// ==========================================

// Preserve compatibility with existing imports.

export const styles = appearanceStyles.light;
