import { StyleSheet } from "react-native";

import { BrandColors } from "../../../constants/theme";

import {
  DEFAULT_READER_APPEARANCE,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "../readerAppearance";

// ==========================================
// DYNAMIC BISMILLAH CARD STYLES
// ==========================================

export function createBismillahCardStyles(
  appearance: ReaderAppearance = DEFAULT_READER_APPEARANCE,
) {
  const colors = getReaderAppearanceColors(appearance);

  const isLight = appearance === "light";

  return StyleSheet.create({
    // ========================================
    // BISMILLAH CARD
    // ========================================

    container: {
      backgroundColor: isLight ? BrandColors.lightGreen : colors.surface,

      borderWidth: 1,

      borderColor: colors.border,

      borderRadius: 12,

      paddingHorizontal: 20,
      paddingVertical: 18,

      marginBottom: 16,

      alignItems: "center",

      gap: 8,
    },

    // ========================================
    // ORIGINAL ARABIC TEXT
    // ========================================

    arabicText: {
      fontFamily: "AmiriQuran_400Regular",

      fontSize: 32,
      lineHeight: 60,

      color: isLight ? BrandColors.primary : colors.arabicText,

      textAlign: "center",
      writingDirection: "rtl",
    },

    // ========================================
    // TRANSLATION TEXT
    // ========================================

    translationText: {
      width: "100%",

      fontSize: 17,
      lineHeight: 32,

      color: isLight ? BrandColors.primary : colors.translationText,

      textAlign: "center",
    },

    // ========================================
    // URDU TRANSLATION
    // ========================================

    urduTranslation: {
      fontFamily: "NotoNastaliqUrdu_400Regular",

      writingDirection: "rtl",

      lineHeight: 40,
    },

    // ========================================
    // ENGLISH TRANSLATION
    // ========================================

    englishTranslation: {
      writingDirection: "ltr",
    },
  });
}

// ==========================================
// PRE-CREATED APPEARANCE STYLES
// ==========================================

// Create each stylesheet once and reuse it.

const appearanceStyles = {
  light: createBismillahCardStyles("light"),

  sepia: createBismillahCardStyles("sepia"),

  dark: createBismillahCardStyles("dark"),
};

// ==========================================
// GET BISMILLAH CARD STYLES
// ==========================================

export function getBismillahCardStyles(
  appearance: ReaderAppearance = DEFAULT_READER_APPEARANCE,
) {
  return appearanceStyles[appearance] ?? appearanceStyles.light;
}

// Preserve compatibility with existing imports.

export const styles = appearanceStyles.light;
