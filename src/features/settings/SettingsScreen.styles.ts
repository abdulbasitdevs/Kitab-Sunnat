import { StyleSheet } from "react-native";

import { AppFonts, BrandColors as COLORS } from "../../constants/theme";

export const styles = StyleSheet.create({
  // ==========================================
  // SCREEN LAYOUT
  // ==========================================

  safeArea: {
    flex: 1,

    backgroundColor: COLORS.primary,
  },

  container: {
    flex: 1,

    width: "100%",
    maxWidth: 600,

    alignSelf: "center",

    backgroundColor: COLORS.background,
  },

  // ==========================================
  // SCREEN HEADER
  // ==========================================

  header: {
    backgroundColor: COLORS.primary,

    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  goldDivider: {
    height: 2,

    backgroundColor: COLORS.gold,
  },

  // ==========================================
  // SCROLLABLE CONTENT
  // ==========================================

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 24,
  },

  // ==========================================
  // SCREEN INTRODUCTION
  // ==========================================

  intro: {
    marginBottom: 18,
  },

  introTitle: {
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 26,

    color: COLORS.primary,
  },

  introDescription: {
    fontSize: 12,
    lineHeight: 20,

    color: COLORS.muted,

    marginTop: 5,
  },

  // ==========================================
  // SETTINGS CATEGORIES
  // ==========================================

  categories: {
    gap: 12,
  },

  categoryCard: {
    flexDirection: "row",
    alignItems: "center",

    minHeight: 96,

    gap: 12,

    paddingHorizontal: 13,
    paddingVertical: 12,

    backgroundColor: COLORS.white,

    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
  },

  pressedCard: {
    opacity: 0.75,

    backgroundColor: COLORS.lightGreen,
  },

  // ==========================================
  // CATEGORY ICON
  // ==========================================

  categoryIcon: {
    width: 46,
    height: 46,

    flexShrink: 0,

    borderRadius: 12,

    backgroundColor: COLORS.lightGreen,

    alignItems: "center",
    justifyContent: "center",
  },

  // ==========================================
  // CATEGORY INFORMATION
  // ==========================================

  categoryContent: {
    flex: 1,
    minWidth: 0,
  },

  categoryTitle: {
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 22,

    color: COLORS.text,
  },

  categoryUrdu: {
    fontFamily: AppFonts.urdu,

    fontSize: 13,
    lineHeight: 30,

    color: COLORS.secondary,

    textAlign: "left",
    writingDirection: "rtl",
  },

  categoryDescription: {
    fontSize: 11,
    lineHeight: 17,

    color: COLORS.muted,

    marginTop: 2,
  },

  // ==========================================
  // RESTORE DEFAULT SETTINGS
  // ==========================================

  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",

    gap: 9,

    minHeight: 48,

    paddingHorizontal: 12,
    paddingVertical: 12,

    marginTop: 22,

    backgroundColor: COLORS.white,

    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
  },

  resetText: {
    fontSize: 13,
    fontWeight: "600",

    color: COLORS.primary,
  },

  // ==========================================
  // DEVELOPMENT NOTICE
  // ==========================================

  notice: {
    flexDirection: "row",
    alignItems: "center",

    gap: 10,

    padding: 14,

    marginTop: 14,

    backgroundColor: COLORS.lightGreen,

    borderRadius: 11,

    borderWidth: 1,
    borderColor: COLORS.border,
  },

  noticeText: {
    flex: 1,

    fontSize: 12,
    lineHeight: 20,

    color: COLORS.primary,
  },

  // ==========================================
  // SCREEN FOOTER
  // ==========================================

  footer: {
    alignItems: "center",

    marginTop: 24,

    paddingTop: 18,
    paddingBottom: 8,

    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  footerTitle: {
    fontSize: 15,
    fontWeight: "700",

    color: COLORS.primary,

    textAlign: "center",
  },

  footerUrdu: {
    fontFamily: AppFonts.urdu,

    fontSize: 15,
    lineHeight: 34,

    color: COLORS.secondary,

    textAlign: "center",
    writingDirection: "rtl",
  },

  footerNote: {
    fontSize: 11,
    lineHeight: 18,

    color: COLORS.muted,

    textAlign: "center",
  },
});
