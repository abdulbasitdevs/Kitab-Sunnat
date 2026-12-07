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

  header: {
    backgroundColor: COLORS.primary,

    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingBottom: 24,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 16,

    gap: 16,
  },

  // ==========================================
  // APPLICATION VERSION
  // ==========================================

  versionContainer: {
    backgroundColor: COLORS.primary,

    alignItems: "center",

    paddingTop: 8,
    paddingBottom: 12,

    borderBottomWidth: 2,
    borderBottomColor: COLORS.gold,
  },

  versionText: {
    fontSize: 10,
    fontWeight: "600",

    letterSpacing: 1.5,

    color: COLORS.lightGold,
  },

  // ==========================================
  // GENERAL INFORMATION CARDS
  // ==========================================

  card: {
    backgroundColor: COLORS.white,

    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,

    padding: 16,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",

    gap: 10,

    marginBottom: 12,
  },

  cardIcon: {
    width: 40,
    height: 40,

    borderRadius: 11,

    backgroundColor: COLORS.lightGreen,

    alignItems: "center",
    justifyContent: "center",
  },

  cardTitle: {
    flex: 1,

    fontSize: 16,
    fontWeight: "700",
    lineHeight: 24,

    color: COLORS.primary,
  },

  cardDescription: {
    fontSize: 13,
    lineHeight: 23,

    color: "#53665C",
  },

  // ==========================================
  // PREMIUM DEVELOPER CARD
  // ==========================================

  developerCard: {
    backgroundColor: COLORS.white,

    borderWidth: 1,
    borderColor: COLORS.lightGold,
    borderRadius: 18,

    overflow: "hidden",
  },

  developerHeader: {
    backgroundColor: COLORS.lightGreen,

    alignItems: "center",

    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 20,
  },

  // ==========================================
  // DEVELOPER AVATAR
  // ==========================================

  developerAvatar: {
    width: 82,
    height: 82,

    borderRadius: 41,

    backgroundColor: COLORS.primary,

    borderWidth: 2.5,
    borderColor: COLORS.gold,

    alignItems: "center",
    justifyContent: "center",

    marginBottom: 15,
  },

  developerInitials: {
    fontSize: 30,
    fontWeight: "700",

    letterSpacing: 1,

    color: COLORS.lightGold,
  },

  // ==========================================
  // DEVELOPER NAME AND DESIGNATION
  // ==========================================

  developerCredit: {
    fontSize: 10,
    fontWeight: "600",

    letterSpacing: 1.6,

    textTransform: "uppercase",

    color: COLORS.muted,

    textAlign: "center",

    marginBottom: 8,
  },

  developerName: {
    fontSize: 23,
    fontWeight: "700",
    lineHeight: 32,

    color: COLORS.primary,

    textAlign: "center",
  },

  developerUrduName: {
    fontFamily: AppFonts.urdu,

    fontSize: 21,
    lineHeight: 48,

    color: COLORS.secondary,

    textAlign: "center",
    writingDirection: "rtl",
  },

  developerRoleBadge: {
    backgroundColor: COLORS.primary,

    borderRadius: 20,

    paddingHorizontal: 16,
    paddingVertical: 7,

    marginTop: 7,
  },

  developerRole: {
    fontSize: 11,
    fontWeight: "600",

    color: COLORS.lightGold,

    textAlign: "center",
  },

  // ==========================================
  // DEVELOPER DESCRIPTION
  // ==========================================

  developerBody: {
    paddingHorizontal: 18,
    paddingVertical: 18,
  },

  developerDescription: {
    fontSize: 13,
    lineHeight: 23,

    color: "#53665C",

    textAlign: "center",
  },

  goldDivider: {
    height: 1,

    backgroundColor: COLORS.lightGold,

    marginVertical: 15,
  },

  dedicationRow: {
    flexDirection: "row",

    alignItems: "center",
    justifyContent: "center",

    gap: 7,
  },

  dedicationText: {
    flexShrink: 1,

    fontSize: 11,
    fontWeight: "500",
    lineHeight: 19,

    color: COLORS.secondary,

    textAlign: "center",
  },

  // ==========================================
  // APPLICATION VALUES GRID
  // ==========================================

  valuesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",

    justifyContent: "space-between",

    rowGap: 12,
  },

  valueCard: {
    width: "48.5%",

    minHeight: 136,

    backgroundColor: COLORS.white,

    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,

    alignItems: "center",
    justifyContent: "center",

    paddingHorizontal: 8,
    paddingVertical: 15,
  },

  valueIcon: {
    width: 48,
    height: 48,

    borderRadius: 13,

    backgroundColor: COLORS.lightGreen,

    alignItems: "center",
    justifyContent: "center",

    marginBottom: 10,
  },

  valueTitle: {
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 20,

    color: COLORS.primary,

    textAlign: "center",
  },

  valueDescription: {
    fontSize: 10,
    lineHeight: 17,

    color: COLORS.muted,

    textAlign: "center",

    marginTop: 5,
  },

  // ==========================================
  // APPLICATION INFORMATION TABLE
  // ==========================================

  infoRow: {
    flexDirection: "row",

    alignItems: "center",
    justifyContent: "space-between",

    minHeight: 42,

    gap: 12,

    paddingVertical: 8,
  },

  infoLabel: {
    flexShrink: 0,

    fontSize: 12,
    lineHeight: 20,

    color: COLORS.muted,
  },

  infoValue: {
    flex: 1,

    fontSize: 12,
    fontWeight: "600",
    lineHeight: 20,

    color: COLORS.text,

    textAlign: "right",
  },

  infoDivider: {
    height: 1,

    backgroundColor: COLORS.border,
  },

  // ==========================================
  // DUA AND ACKNOWLEDGEMENT
  // ==========================================

  duaCard: {
    backgroundColor: COLORS.primary,

    borderWidth: 1,
    borderColor: COLORS.gold,
    borderRadius: 18,

    alignItems: "center",

    paddingHorizontal: 20,
    paddingVertical: 24,

    gap: 8,
  },

  duaArabic: {
    fontFamily: AppFonts.quran,

    fontSize: 30,
    lineHeight: 58,

    color: COLORS.lightGold,

    textAlign: "center",
    writingDirection: "rtl",
  },

  duaTitle: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 24,

    color: COLORS.white,

    textAlign: "center",
  },

  duaDescription: {
    fontSize: 12,
    lineHeight: 22,

    color: "#D5E6DC",

    textAlign: "center",
  },

  // ==========================================
  // SCREEN FOOTER
  // ==========================================

  footer: {
    alignItems: "center",

    paddingVertical: 12,

    gap: 6,
  },

  footerCredit: {
    fontSize: 11,
    lineHeight: 18,

    color: COLORS.muted,

    textAlign: "center",
  },

  footerName: {
    fontSize: 12,
    fontWeight: "600",

    color: COLORS.secondary,

    textAlign: "center",
  },
});
