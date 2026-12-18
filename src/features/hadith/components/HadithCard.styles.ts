import { StyleSheet } from "react-native";

import { AppFonts, BrandColors as COLORS } from "../../../constants/theme";

export const styles = StyleSheet.create({
  // ==========================================
  // HADITH CARD
  // ==========================================

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },

  // ==========================================
  // TOP ACTION BUTTONS
  // ==========================================

  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 2,
  },

  actionButton: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
  },

  // ==========================================
  // URDU HADITH CONTENT
  // ==========================================

  urduText: {
    fontFamily: AppFonts.urdu,
    fontSize: 20,
    lineHeight: 44,
    color: COLORS.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  // ==========================================
  // ARABIC HADITH CONTENT
  // ==========================================

  arabicText: {
    fontFamily: AppFonts.quran,
    fontSize: 27,
    lineHeight: 48,
    color: COLORS.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  // ==========================================
  // SHOW / HIDE LANGUAGE BUTTON
  // ==========================================

  languageButtonRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  languageButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    borderRadius: 7,
    gap: 5,
  },

  languageButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.primary,
  },

  // ==========================================
  // SECONDARY LANGUAGE CONTENT
  // ==========================================

  expandedContent: {
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },

  expandedTitle: {
    fontFamily: AppFonts.urdu,
    fontSize: 16,
    lineHeight: 36,
    color: COLORS.primary,
    textAlign: "right",
    writingDirection: "rtl",
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  // ==========================================
  // COMPACT HADITH FOOTER
  // ==========================================

  footer: {
    gap: 2,
    marginTop: -4,
  },

  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 24,
    gap: 8,
  },

  // ==========================================
  // FOOTER LEFT AND RIGHT SECTIONS
  // ==========================================

  footerLeft: {
    flexShrink: 0,
    minWidth: 0,
    alignItems: "flex-start",
  },

  footerRight: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-end",
  },

  // ==========================================
  // FOOTER SHARE BUTTON
  // ==========================================

  footerShareButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    minHeight: 32,
    gap: 5,
  },

  // ==========================================
  // FOOTER ENGLISH REFERENCE TEXT
  // ==========================================

  referenceText: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: "500",
    color: COLORS.primary,
    textAlign: "left",
    writingDirection: "ltr",
  },

  // ==========================================
  // FOOTER URDU BOOK NAME
  // ==========================================

  footerBookName: {
    fontFamily: AppFonts.urdu,
    fontSize: 15,
    lineHeight: 28,
    color: COLORS.primary,
    textAlign: "right",
    writingDirection: "rtl",
  },

  // ==========================================
  // FOOTER HADITH GRADE
  // ==========================================
  // ==========================================
  // INDIVIDUAL HADITH GRADING
  // ==========================================

  gradeText: {
    fontFamily: AppFonts.urdu,
    fontSize: 13,
    lineHeight: 26,
    color: COLORS.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  sahihText: {
    color: COLORS.success,
  },

  // ==========================================
  // HADITH SHARE POPUP
  // ==========================================

  shareOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },

  shareBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },

  sharePopup: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 12,
  },

  // ==========================================
  // SHARE POPUP HEADER
  // ==========================================

  sharePopupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  sharePopupTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primary,
  },

  shareCloseButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },

  sharePopupDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
  },

  // ==========================================
  // SOCIAL SHARE OPTIONS
  // ==========================================

  socialShareRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 6,
  },

  socialShareItem: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    gap: 6,
  },

  socialShareIcon: {
    width: 52,
    height: 52,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },

  socialShareLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.text,
    textAlign: "center",
  },

  socialShareHint: {
    fontSize: 10,
    color: COLORS.muted,
    textAlign: "center",
  },

  // ==========================================
  // ADDITIONAL SHARE OPTIONS
  // ==========================================

  shareOptionButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.lightGreen,
    borderRadius: 9,
    paddingHorizontal: 10,
    gap: 9,
  },

  shareOptionText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },

  // ==========================================
  // SHARE FEEDBACK
  // ==========================================

  shareNoticeText: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    textAlign: "center",
  },

  // ==========================================
  // OPEN SELECTED SOCIAL PLATFORM
  // ==========================================

  shareOpenButton: {
    minHeight: 44,
    backgroundColor: COLORS.primary,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },

  shareOpenButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.white,
  },
});
