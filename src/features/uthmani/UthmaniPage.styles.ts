import { StyleSheet } from "react-native";

import { AppFonts } from "../../constants/theme";

// ==========================================
// CLASSIC MUSHAF DESIGN A
// ==========================================

export const MUSHAF_COLORS = {
  paper: "#FFF9E9",
  cream: "#F5EBD4",
  green: "#064E3B",
  darkGreen: "#043C2D",
  gold: "#B89A52",
  lightGold: "#DFCEA0",
  text: "#171C16",
  muted: "#807052",
} as const;

// ==========================================
// PAGE DIMENSIONS
// ==========================================

export const MUSHAF_LAYOUT = {
  fontSize: 26,
  lineHeight: 44,
  pagePadding: 6,
  outerBorder: 1,
  outerPadding: 2,
  decorativeBorder: 0,
  decorativePadding: 26,
  innerBorder: 1,
  innerPadding: 10,
} as const;

// ==========================================
// PAGE STYLES
// ==========================================

export const styles = StyleSheet.create({
  pageContainer: {
    width: "100%",
    paddingHorizontal: MUSHAF_LAYOUT.pagePadding,
    paddingVertical: 8,
  },

  outerFrame: {
    backgroundColor: "#E8D19A",
    borderWidth: MUSHAF_LAYOUT.outerBorder,
    borderColor: "#B89A52",
    padding: MUSHAF_LAYOUT.outerPadding,
    borderRadius: 2,
  },

  decorativeFrame: {
    position: "relative",
    borderWidth: MUSHAF_LAYOUT.decorativeBorder,
    padding: MUSHAF_LAYOUT.decorativePadding,
    backgroundColor: "#032C23",
  },
  innerFrame: {
    position: "relative",
    backgroundColor: "#FFF9EA",
    borderWidth: MUSHAF_LAYOUT.innerBorder,
    borderColor: "#C9A65A",
    paddingHorizontal: MUSHAF_LAYOUT.innerPadding,
    paddingVertical: 18,
  },

  openingPage: {
    paddingTop: 48,
    paddingBottom: 48,
    backgroundColor: "#FFF9E9",
  },

  // Traditional Surah heading.

  surahHeadingOuter: {
    backgroundColor: "#D5BA76",
    borderWidth: 1,
    borderColor: "#A48740",
    padding: 3,
    borderRadius: 24,
    marginVertical: 12,
  },

  surahHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#064E3B",
    borderWidth: 2,
    borderColor: "#F1DDA3",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },

  headingOrnament: {
    color: "#F1DDA3",
    fontSize: 24,
    lineHeight: 34,
    textAlign: "center",
  },

  surahHeadingText: {
    flex: 1,
    fontFamily: AppFonts.quran,
    fontSize: 25,
    lineHeight: 42,
    color: MUSHAF_COLORS.paper,
    textAlign: "center",
    writingDirection: "rtl",
  },

  // Opening Bismillah.

  bismillah: {
    fontFamily: AppFonts.quran,
    fontSize: 25,
    lineHeight: 44,
    color: MUSHAF_COLORS.text,
    textAlign: "center",
    writingDirection: "rtl",
    marginVertical: 4,
  },

  // Individual measured Quran lines.

  quranLine: {
    fontFamily: AppFonts.quran,
    fontSize: MUSHAF_LAYOUT.fontSize,
    lineHeight: MUSHAF_LAYOUT.lineHeight,
    color: MUSHAF_COLORS.text,
    writingDirection: "rtl",
    textAlign: "right",
    includeFontPadding: false,
  },

  openingPageLine: {
    textAlign: "center",
    marginVertical: 7,
    lineHeight: 48,
    color: "#123D2D",
  },

  // Decorative page footer.

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 16,
  },

  footerDivider: {
    flex: 1,
    height: 1,
    backgroundColor: MUSHAF_COLORS.gold,
  },

  pageNumberBox: {
    minWidth: 38,
    minHeight: 30,
    borderWidth: 1,
    borderColor: MUSHAF_COLORS.gold,
    backgroundColor: MUSHAF_COLORS.cream,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },

  pageNumber: {
    color: MUSHAF_COLORS.darkGreen,
    fontSize: 13,
    fontWeight: "600",
  },
});
