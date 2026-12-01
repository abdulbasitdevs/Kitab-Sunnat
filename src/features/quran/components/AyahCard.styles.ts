import { StyleSheet } from "react-native";

import { BrandColors } from "../../../constants/theme";

import {
  DEFAULT_READER_APPEARANCE,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "../readerAppearance";

// ==========================================
// DYNAMIC AYAH CARD STYLES
// ==========================================

export function createAyahCardStyles(
  appearance: ReaderAppearance = DEFAULT_READER_APPEARANCE,
) {
  const colors = getReaderAppearanceColors(appearance);

  const isLight = appearance === "light";

  return StyleSheet.create({
    // ========================================
    // AYAH CARD
    // ========================================

    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 18,
      marginBottom: 12,
    },

    // ========================================
    // AYAH HEADER
    // ========================================

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      columnGap: 6,
      rowGap: 8,
      marginBottom: 12,
    },

    headerLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      flexShrink: 0,
    },

    ayahNumberBadge: {
      minWidth: 34,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,

      backgroundColor: isLight
        ? BrandColors.lightGreen
        : colors.badgeBackground,

      alignItems: "center",
      justifyContent: "center",
    },

    ayahNumber: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "700",

      color: isLight ? BrandColors.primary : colors.badgeText,
    },

    // ========================================
    // TAFSEER AND TRANSLATION BUTTONS
    // ========================================

    sourceButton: {
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",

      backgroundColor: colors.surface,

      borderWidth: 1,
      borderColor: colors.border,

      borderRadius: 6,
      paddingHorizontal: 9,
      paddingVertical: 4,
    },

    sourceButtonText: {
      color: colors.buttonText,

      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
    },

    buttonPressed: {
      opacity: 0.65,
    },

    // ========================================
    // RIGHT SIDE HEADER ACTIONS
    // ========================================

    headerActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginLeft: "auto",
    },

    reference: {
      fontSize: 12,
      color: colors.muted,
    },

    menuButton: {
      minWidth: 26,
      minHeight: 26,

      alignItems: "center",
      justifyContent: "center",

      borderRadius: 6,
    },

    // ========================================
    // ORIGINAL ARABIC QURAN
    // ========================================

    arabicText: {
      fontFamily: "AmiriQuran_400Regular",

      fontSize: 30,
      lineHeight: 65,

      color: isLight ? BrandColors.text : colors.arabicText,

      textAlign: "right",
      writingDirection: "rtl",
    },

    divider: {
      height: 1,

      backgroundColor: colors.divider,

      marginVertical: 16,
    },

    // ========================================
    // URDU TRANSLATION
    // ========================================

    urduTranslation: {
      fontFamily: "NotoNastaliqUrdu_400Regular",

      fontSize: 18,
      lineHeight: 42,

      color: colors.translationText,

      textAlign: "right",
      writingDirection: "rtl",
    },

    // ========================================
    // ENGLISH TRANSLATION
    // ========================================

    englishTranslation: {
      fontSize: 16,
      lineHeight: 28,

      color: colors.translationText,

      textAlign: "left",
    },

    // ========================================
    // COMPACT TAFSEER ACTIONS
    // ========================================

    actions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      alignItems: "center",

      marginTop: 8,
    },

    tafseerButton: {
      alignSelf: "flex-start",

      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",

      gap: 5,

      borderWidth: 1,
      borderColor: colors.border,

      borderRadius: 6,

      paddingHorizontal: 8,
      paddingVertical: 2,
    },

    tafseerButtonActive: {
      backgroundColor: colors.selectedBackground,

      borderColor: colors.selectedBorder,
    },

    tafseerButtonText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",

      color: colors.buttonText,
    },

    // ========================================
    // TAFSEER CONTAINER
    // ========================================

    tafseerContainer: {
      backgroundColor: isLight ? BrandColors.softGold : colors.surface,

      borderRadius: 10,
      padding: 16,
      marginTop: 14,
    },

    tafseerNote: {
      width: "100%",
    },

    // ========================================
    // ORIGINAL TAFSEER REFERENCE NUMBER
    // ========================================

    tafseerReference: {
      fontFamily: "NotoNastaliqUrdu_400Regular",

      fontSize: 15,
      lineHeight: 34,

      color: colors.primary,

      textAlign: "right",
      writingDirection: "rtl",

      marginBottom: 8,
    },

    // ========================================
    // ORIGINAL TAFSEER TEXT
    // ========================================

    tafseerText: {
      fontFamily: "NotoNastaliqUrdu_400Regular",

      fontSize: 17,
      lineHeight: 40,

      color: colors.tafseerText,

      textAlign: "right",
      writingDirection: "rtl",
    },

    tafseerDivider: {
      height: 1,

      backgroundColor: colors.divider,

      marginVertical: 18,
    },

    // ========================================
    // TAFSEER LOADING AND ERROR STATES
    // ========================================

    tafseerStatus: {
      alignItems: "center",
      justifyContent: "center",

      paddingVertical: 12,

      gap: 10,
    },

    tafseerLoadingText: {
      fontSize: 13,
      lineHeight: 22,

      color: colors.muted,

      textAlign: "center",
    },

    tafseerErrorText: {
      fontSize: 13,
      lineHeight: 22,

      color: isLight ? "#B45309" : colors.error,

      textAlign: "center",
    },

    tafseerRetryButton: {
      alignSelf: "center",

      backgroundColor: colors.card,

      marginTop: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },

    // ========================================
    // NO DIRECT TAFSEER NOTE
    // ========================================

    unavailableText: {
      fontFamily: "NotoNastaliqUrdu_400Regular",

      fontSize: 15,
      lineHeight: 36,

      color: colors.muted,

      textAlign: "center",
      writingDirection: "rtl",

      paddingVertical: 6,
    },
  });
}

// ==========================================
// PRE-CREATED THEME STYLES
// ==========================================

// Create each stylesheet only once.
// All Ayah cards reuse these styles.

const appearanceStyles = {
  light: createAyahCardStyles("light"),

  sepia: createAyahCardStyles("sepia"),

  dark: createAyahCardStyles("dark"),
};

// ==========================================
// GET AYAH CARD STYLES
// ==========================================

export function getAyahCardStyles(
  appearance: ReaderAppearance = DEFAULT_READER_APPEARANCE,
) {
  return appearanceStyles[appearance] ?? appearanceStyles.light;
}

// Preserve compatibility with existing imports.

export const styles = appearanceStyles.light;
