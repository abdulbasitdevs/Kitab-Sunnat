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

  scrollContent: {
    paddingBottom: 24,
  },

  // ==========================================
  // HOME HEADER
  // ==========================================

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },

  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 64,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.12)",
  },

  headerButton: {
    flex: 1,
    height: 48,
    justifyContent: "center",
    alignItems: "flex-start",
  },

  headerCenter: {
    position: "absolute",
    left: "35%",
    right: "35%",
    alignItems: "center",
    justifyContent: "center",
  },
  urduName: {
    fontFamily: AppFonts.urdu,
    color: COLORS.lightGold,
    fontSize: 24,
    lineHeight: 56,
    textAlign: "right",
    writingDirection: "rtl",
  },

  headerRight: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-end",
    justifyContent: "center",
  },

  homeLabel: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.white,
  },

  locationTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 18,
    gap: 12,
  },

  locationSection: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  locationDetails: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  locationName: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },

  locationDate: {
    color: "#CDE2D8",
    fontSize: 11,
    lineHeight: 17,
  },

  localTimeSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  localTime: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },

  dayNightLabel: {
    color: "#CDE2D8",
    fontSize: 11,
    marginTop: 4,
  },
  // ==========================================
  // NEXT PRAYER
  // ==========================================

  nextPrayerCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 15,

    paddingHorizontal: 14,
    paddingVertical: 12,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    borderWidth: 1,
    borderColor: "#39745F",

    gap: 10,
  },

  prayerInfo: {
    flex: 1,
  },

  prayerLabel: {
    color: "#CDE2D8",
    fontSize: 11,
    fontWeight: "500",
  },

  nextPrayerTime: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: "700",

    marginVertical: 4,
  },

  dateText: {
    color: "#CDE2D8",
    fontSize: 11,
  },
  // ==========================================
  // MAIN CONTENT
  // ==========================================

  content: {
    paddingHorizontal: 16,
  },
  // ==========================================
  // NATIVE PRAYER ALARM WARNING
  // ==========================================

  prayerAlarmWarning: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FCD34D",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    gap: 4,
  },

  prayerAlarmWarningTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#92400E",
  },

  prayerAlarmWarningText: {
    fontSize: 12,
    lineHeight: 18,
    color: "#78350F",
  },
  prayerRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 10,
  },

  prayerCard: {
    flex: 1,

    backgroundColor: COLORS.white,
    borderRadius: 10,

    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 2,

    alignItems: "center",
    justifyContent: "center",

    borderWidth: 1,
    borderColor: COLORS.border,
  },

  prayerName: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: "700",

    marginBottom: 3,
  },

  prayerTime: {
    fontSize: 10,
    color: COLORS.text,
    fontWeight: "500",
    textAlign: "center",
  },
  activePrayerCard: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  activePrayerText: {
    color: COLORS.lightGold,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 23,
    marginBottom: 14,
  },

  // ==========================================
  // MAIN FEATURE CARDS
  // ==========================================

  mainCardsRow: {
    flexDirection: "row",
    gap: 12,
  },

  mainCardsRowSpacing: {
    marginTop: 12,
  },

  mainCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 175,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  mainCardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.white,
    marginTop: 10,
    textAlign: "center",
  },

  mainCardArabic: {
    fontFamily: "NotoNastaliqUrdu_400Regular",
    fontSize: 17,
    lineHeight: 38,
    color: COLORS.lightGold,
    textAlign: "center",
    writingDirection: "rtl",
  },

  mainCardSubtitle: {
    fontSize: 11,
    lineHeight: 16,
    color: "#D5E6DC",
    marginTop: 3,
    textAlign: "center",
  },

  // ==========================================
  // CONTINUE READING
  // ==========================================

  continueCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E5EDE2",
    borderRadius: 12,
    padding: 13,
    marginTop: 16,
    gap: 11,
  },

  continueIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: "#D5E4D6",
    justifyContent: "center",
    alignItems: "center",
  },

  continueText: {
    flex: 1,
  },

  continueTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "700",
  },

  continueSubtitle: {
    color: "#53665C",
    fontSize: 12,
    marginTop: 5,
  },

  // ==========================================
  // DAILY GUIDANCE
  // ==========================================

  ayahCard: {
    backgroundColor: "#F1EBDD",
    borderRadius: 16,
    marginTop: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E7DBC0",
  },

  ayahHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2D6BA",
  },

  ayahHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: "#79602D",
  },

  ayahHeadingUrdu: {
    fontFamily: "NotoNastaliqUrdu_400Regular",
    fontSize: 17,
    lineHeight: 36,
    color: "#79602D",
    textAlign: "right",
    writingDirection: "rtl",
  },

  ayahArabic: {
    fontFamily: AppFonts.quran,
    color: COLORS.primary,
    fontSize: 29,
    lineHeight: 60,
    textAlign: "right",
    writingDirection: "rtl",
    marginTop: 14,
  },

  ayahTranslation: {
    fontFamily: "NotoNastaliqUrdu_400Regular",
    color: COLORS.text,
    fontSize: 17,
    lineHeight: 40,
    textAlign: "right",
    writingDirection: "rtl",
    marginTop: 10,
  },

  ayahFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#E2D6BA",
    paddingTop: 14,
    marginTop: 16,
    gap: 12,
  },

  ayahReference: {
    flexShrink: 1,
    color: "#79602D",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 20,
  },

  // ==========================================
  // DAILY GUIDANCE STATUS
  // ==========================================

  guidanceStatus: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    gap: 10,
  },

  guidanceStatusText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 22,
    textAlign: "center",
  },

  guidanceRetryButton: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 4,
  },

  guidanceRetryText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "600",
  },

  // ==========================================
  // DEVELOPMENT NOTICE
  // ==========================================

  notice: {
    marginTop: 12,
    padding: 14,
    backgroundColor: "#E5EDE2",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  noticeTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "700",
  },

  noticeText: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
});
