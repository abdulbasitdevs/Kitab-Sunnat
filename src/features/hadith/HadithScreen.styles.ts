import { StyleSheet } from "react-native";

import { AppFonts, BrandColors as COLORS } from "../../constants/theme";

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    minHeight: 0,
    backgroundColor: COLORS.primary,
  },

  container: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    backgroundColor: COLORS.background,
    overflow: "hidden",
  },

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },

  content: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 12,
    paddingTop: 12,
  },

  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 8,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },

  countText: {
    fontSize: 12,
    color: COLORS.muted,
  },

  // ==========================================
  // COMPACT KITABAIN LIST HEADER
  // ==========================================

  kitabsCompactListHeader: {
    minHeight: 26,
    marginBottom: 6,
    gap: 6,
  },

  totalCollectionHadiths: {
    flex: 1,
    minWidth: 0,
    fontSize: 11,
    lineHeight: 18,
    fontWeight: "400",
    color: COLORS.muted,
    textAlign: "center",
  },

  list: {
    flex: 1,
    minHeight: 0,
  },

  listContent: {
    paddingBottom: 20,
  },

  // ==========================================
  // COLLECTION ICON
  // ==========================================

  collectionIcon: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },

  // ==========================================
  // COLLECTION GRID ROW
  // ==========================================

  collectionRow: {
    flexDirection: "row-reverse",
    alignItems: "stretch",
    gap: 10,
    marginBottom: 10,
  },

  // ==========================================
  // COLLECTION CARDS
  // ==========================================

  collectionCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 176,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  collectionCardUnavailable: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
  },

  collectionInfo: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },

  collectionUrdu: {
    fontFamily: AppFonts.urdu,
    fontSize: 21,
    lineHeight: 42,
    color: COLORS.primary,
    textAlign: "center",
    writingDirection: "rtl",
  },

  collectionEnglish: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    color: COLORS.text,
    textAlign: "center",
  },

  // ==========================================
  // COLLECTION AVAILABILITY
  // ==========================================

  collectionStatus: {
    fontSize: 11,
    lineHeight: 18,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 2,
  },

  collectionAvailableText: {
    color: COLORS.success,
  },

  collectionUnavailableText: {
    color: COLORS.muted,
  },

  // ==========================================
  // COLLECTION TITLE
  // ==========================================

  selectedCollection: {
    fontFamily: AppFonts.urdu,
    fontSize: 23,
    lineHeight: 48,
    color: COLORS.primary,
    textAlign: "center",
    marginBottom: 8,
  },

  // ==========================================
  // LANGUAGE AND BOOKMARK SELECTION
  // ==========================================

  languageTabs: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 6,
    marginBottom: 8,
  },
  languageTab: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.lightGreen,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 8,
    gap: 5,
  },

  activeLanguageTab: {
    backgroundColor: COLORS.primary,
  },

  languageText: {
    minWidth: 0,
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: COLORS.primary,
    textAlign: "center",
  },

  activeLanguageText: {
    color: COLORS.white,
  },

  // ==========================================
  // BOOKMARK TAB TEXT AND ICON
  // ==========================================

  bookmarkTabText: {
    fontSize: 12,
    fontWeight: "600",
  },

  bookmarkTabIcon: {
    flexShrink: 0,
  },

  // ==========================================
  // KITAB CARDS
  // ==========================================

  kitabCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    minHeight: 68,
  },

  // ==========================================
  // KITAB NUMBER
  // ==========================================

  numberBox: {
    minWidth: 42,
    minHeight: 42,
    paddingHorizontal: 7,
    borderRadius: 11,
    backgroundColor: COLORS.lightGreen,
    justifyContent: "center",
    alignItems: "center",
  },

  numberText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },

  // ==========================================
  // KITAB TOTAL AHADITH COUNT
  // ==========================================

  kitabHadithCount: {
    fontSize: 11,
    lineHeight: 18,
    fontWeight: "400",
    color: COLORS.muted,
    textAlign: "left",
    writingDirection: "ltr",
    flexShrink: 0,
    marginLeft: 2,
  },

  // ==========================================
  // KITAB NAME — URDU
  // ==========================================

  kitabUrdu: {
    flex: 1,
    fontFamily: AppFonts.urdu,
    fontSize: 19,
    lineHeight: 40,
    color: COLORS.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  // ==========================================
  // KITAB NAME — ARABIC
  // ==========================================

  kitabArabic: {
    flex: 1,
    fontFamily: AppFonts.quran,
    fontSize: 23,
    lineHeight: 42,
    color: COLORS.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  // ==========================================
  // LOADING AND ERROR STATES
  // ==========================================

  statusContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 12,
  },

  statusText: {
    fontSize: 14,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 22,
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },

  retryText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "600",
  },
});
