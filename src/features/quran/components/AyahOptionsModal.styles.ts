import { StyleSheet } from "react-native";

import { BrandColors } from "../../../constants/theme";

import {
  DEFAULT_READER_APPEARANCE,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "../readerAppearance";

const URDU_FONT = "NotoNastaliqUrdu_400Regular";

// ==========================================
// DYNAMIC MODAL STYLES
// ==========================================

export function createAyahOptionsModalStyles(
  appearance: ReaderAppearance = DEFAULT_READER_APPEARANCE,
) {
  const colors = getReaderAppearanceColors(appearance);

  const isLight = appearance === "light";

  return StyleSheet.create({
    // ========================================
    // MODAL BACKGROUND
    // ========================================

    overlay: {
      flex: 1,
      justifyContent: "flex-end",
      alignItems: "center",
      backgroundColor: colors.overlay,
    },

    backdrop: {
      ...StyleSheet.absoluteFill,
    },

    // ========================================
    // BOTTOM SHEET
    // ========================================

    sheet: {
      width: "100%",
      maxWidth: 620,
      maxHeight: "88%",
      flexShrink: 1,

      backgroundColor: colors.card,

      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,

      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 24,

      elevation: 12,

      shadowColor: "#000000",
      shadowOpacity: 0.12,
      shadowRadius: 20,

      shadowOffset: {
        width: 0,
        height: -5,
      },
    },

    handle: {
      width: 36,
      height: 4,

      borderRadius: 10,

      backgroundColor: isLight ? "#CFD8D1" : colors.border,

      alignSelf: "center",
      marginBottom: 14,
    },

    // ========================================
    // MODAL HEADER
    // ========================================

    header: {
      flexDirection: "row",
      alignItems: "center",

      gap: 10,

      paddingBottom: 12,

      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },

    headerTitles: {
      flex: 1,
      minWidth: 0,

      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",

      gap: 8,
    },

    title: {
      flex: 1,

      fontSize: 16,
      lineHeight: 23,
      fontWeight: "700",

      color: colors.primary,

      textAlign: "left",
    },

    urduTitle: {
      flex: 1,

      fontFamily: URDU_FONT,
      fontSize: 15,
      lineHeight: 34,

      color: colors.primary,

      textAlign: "right",
      writingDirection: "rtl",
    },

    backButton: {
      width: 34,
      height: 34,

      borderRadius: 9,

      backgroundColor: colors.buttonBackground,

      alignItems: "center",
      justifyContent: "center",
    },

    closeButton: {
      width: 32,
      height: 32,

      borderRadius: 16,

      backgroundColor: isLight ? BrandColors.background : colors.surface,

      alignItems: "center",
      justifyContent: "center",
    },

    // ========================================
    // AYAH REFERENCE
    // ========================================

    referenceCard: {
      flexDirection: "row",
      alignItems: "center",

      backgroundColor: isLight ? BrandColors.background : colors.surface,

      borderRadius: 8,

      paddingHorizontal: 12,
      paddingVertical: 7,

      marginTop: 10,
    },

    referenceEnglish: {
      fontSize: 12,
      fontWeight: "500",

      color: colors.muted,
    },

    // ========================================
    // SCROLLABLE CONTENT
    // ========================================

    scroll: {
      flexGrow: 0,
      flexShrink: 1,
    },

    scrollContent: {
      paddingTop: 12,
      paddingBottom: 4,
    },

    // ========================================
    // OPTIONS AND SHARE ACTIONS
    // ========================================

    optionRow: {
      flexDirection: "row",
      alignItems: "center",

      gap: 12,

      minHeight: 52,

      paddingVertical: 9,
      paddingHorizontal: 4,

      borderRadius: 9,
    },

    optionIcon: {
      width: 36,
      height: 36,

      borderRadius: 9,

      backgroundColor: isLight ? BrandColors.background : colors.surface,

      alignItems: "center",
      justifyContent: "center",
    },

    optionTitle: {
      flex: 1,

      fontSize: 14,
      fontWeight: "500",
      lineHeight: 21,

      color: colors.text,
    },

    pressedRow: {
      opacity: 0.7,
    },

    divider: {
      height: 1,

      backgroundColor: colors.divider,
    },

    // ========================================
    // SOURCE SELECTION
    // ========================================

    selectionRow: {
      flexDirection: "row",
      alignItems: "center",

      gap: 12,

      minHeight: 48,

      paddingHorizontal: 12,
      paddingVertical: 7,

      marginBottom: 8,

      borderRadius: 10,

      borderWidth: 1,
      borderColor: colors.border,

      backgroundColor: colors.card,
    },

    selectedRow: {
      backgroundColor: colors.selectedBackground,

      borderColor: colors.selectedBorder,
    },

    disabledRow: {
      opacity: 0.5,
    },

    // ========================================
    // RADIO INDICATOR
    // ========================================

    selectionCircle: {
      width: 19,
      height: 19,

      borderRadius: 10,

      borderWidth: 1.5,

      borderColor: isLight ? "#B4BDB6" : colors.muted,

      backgroundColor: "transparent",

      alignItems: "center",
      justifyContent: "center",

      flexShrink: 0,
    },

    selectionCircleActive: {
      backgroundColor: colors.primary,

      borderColor: colors.primary,
    },

    // ========================================
    // SOURCE INFORMATION
    // ========================================

    selectionContent: {
      flex: 1,
      minWidth: 0,
    },

    sourceNameRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
    },

    selectionName: {
      flex: 1,

      fontFamily: URDU_FONT,

      fontSize: 13,
      lineHeight: 29,

      color: colors.text,

      textAlign: "right",
      writingDirection: "rtl",
    },

    // ========================================
    // COMPACT TAFSEER SELECTION
    // ========================================

    translationSheet: {
      height: "97%",
      maxHeight: "97%",
    },

    tafseerSheet: {
      height: "97%",
      maxHeight: "97%",
    },

    tafseerSelectionRow: {
      minHeight: 44,
      paddingHorizontal: 10,
      paddingVertical: 5,
      marginBottom: 6,
      gap: 8,
    },

    tafseerNameRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },

    tafseerBookColumn: {
      flex: 1,
      minWidth: 0,
    },

    tafseerBookName: {
      fontFamily: URDU_FONT,
      fontSize: 13,
      lineHeight: 29,
      color: colors.text,
      textAlign: "left",
      writingDirection: "rtl",
    },

    tafseerAuthorName: {
      flex: 1,
      minWidth: 0,
      fontFamily: URDU_FONT,
      fontSize: 13,
      lineHeight: 29,
      color: colors.secondary,
      textAlign: "right",
      writingDirection: "rtl",
    },

    tafseerDefaultLabel: {
      alignSelf: "flex-start",
      fontSize: 10,
      fontWeight: "600",
      color: colors.primary,
      marginBottom: 2,
    },

    selectedText: {
      color: colors.primary,
    },

    defaultLabel: {
      alignSelf: "flex-end",

      fontSize: 10,
      fontWeight: "600",

      color: colors.primary,

      marginTop: 2,
      marginBottom: 4,
    },

    // ========================================
    // SOURCE AVAILABILITY
    // ========================================

    availabilityRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",

      gap: 8,
    },

    availabilityText: {
      flex: 1,

      fontSize: 10,
      lineHeight: 16,

      color: colors.muted,

      textAlign: "left",
    },

    availabilityUrdu: {
      flex: 1,

      fontFamily: URDU_FONT,

      fontSize: 11,
      lineHeight: 26,

      color: colors.muted,

      textAlign: "right",
      writingDirection: "rtl",
    },

    // ========================================
    // ENGLISH TRANSLATION SECTION
    // ========================================

    languageHeader: {
      marginTop: 8,
      marginBottom: 10,

      paddingTop: 12,

      borderTopWidth: 1,

      borderTopColor: colors.border,
    },

    languageTitle: {
      fontSize: 12,
      fontWeight: "600",

      color: colors.muted,
    },

    englishSourceName: {
      fontSize: 14,
      lineHeight: 22,
      fontWeight: "500",

      color: colors.text,
    },

    // ========================================
    // SET TO DEFAULT
    // ========================================

    resetButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",

      gap: 8,

      backgroundColor: isLight ? BrandColors.background : colors.surface,

      borderWidth: 1,
      borderColor: colors.border,

      borderRadius: 9,

      paddingHorizontal: 14,
      paddingVertical: 10,

      marginTop: 10,
    },

    resetText: {
      fontSize: 13,
      fontWeight: "600",

      color: colors.primary,
    },

    // ========================================
    // EMPTY STATE
    // ========================================

    footerNote: {
      textAlign: "center",

      color: colors.muted,

      fontSize: 13,
      lineHeight: 20,

      paddingVertical: 16,
    },
  });
}

// ==========================================
// PRE-CREATED APPEARANCE STYLES
// ==========================================

const appearanceStyles = {
  light: createAyahOptionsModalStyles("light"),

  sepia: createAyahOptionsModalStyles("sepia"),

  dark: createAyahOptionsModalStyles("dark"),
};

// ==========================================
// GET MODAL STYLES
// ==========================================

export function getAyahOptionsModalStyles(
  appearance: ReaderAppearance = DEFAULT_READER_APPEARANCE,
) {
  return appearanceStyles[appearance] ?? appearanceStyles.light;
}

// Preserve existing component compatibility.

export const styles = appearanceStyles.light;
