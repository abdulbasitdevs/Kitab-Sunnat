import { StyleSheet } from "react-native";
import { AppFonts, BrandColors as COLORS } from "../../constants/theme";

export const styles = StyleSheet.create({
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
    paddingBottom: 20,
  },

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },

  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  appName: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: "700",
    letterSpacing: -0.5,
  },

  urduName: {
    fontFamily: AppFonts.quran,
    color: COLORS.lightGold,
    fontSize: 20,
    marginTop: 3,
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  headerButton: {
    width: 36,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },

  greeting: {
    fontFamily: AppFonts.quran,
    color: "#E0EDE5",
    fontSize: 20,
    marginTop: 21,
    marginBottom: 14,
    textAlign: "left",
  },

  nextPrayerCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 15,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#39745F",
  },

  prayerInfo: {
    flex: 1,
  },

  prayerLabel: {
    color: "#CDE2D8",
    fontSize: 12,
    fontWeight: "500",
  },

  nextPrayerTime: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: "700",
    marginVertical: 6,
  },

  dateText: {
    color: "#CDE2D8",
    fontSize: 12,
  },

  content: {
    paddingHorizontal: 16,
  },

  prayerRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 14,
  },

  prayerCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 2,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  prayerName: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 6,
  },

  prayerTime: {
    fontSize: 12,
    color: COLORS.text,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 23,
    marginBottom: 12,
  },

  mainCardsRow: {
    flexDirection: "row",
    gap: 12,
  },

  mainCard: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  mainCardTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.white,
    marginTop: 10,
  },
  mainCardArabic: {
    fontFamily: AppFonts.quran,
    fontSize: 23,
    color: COLORS.lightGold,
    marginTop: 4,
  },

  mainCardSubtitle: {
    fontSize: 11,
    color: "#D5E6DC",
    marginTop: 8,
    textAlign: "center",
  },

  continueCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E5EDE2",
    borderRadius: 12,
    padding: 13,
    marginTop: 12,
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

  essentialsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },

  essentialCard: {
    width: "31.6%",
    minHeight: 84,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 5,
    gap: 8,
  },

  essentialTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },

  ayahCard: {
    backgroundColor: "#F1EBDD",
    borderRadius: 14,
    marginTop: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E7DBC0",
  },

  ayahHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  ayahHeading: {
    fontSize: 13,
    fontWeight: "700",
    color: "#79602D",
  },

  ayahArabic: {
    fontFamily: AppFonts.quran,
    color: COLORS.primary,
    fontSize: 30,
    lineHeight: 55,
    textAlign: "right",
    marginTop: 10,
  },

  ayahTranslation: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 5,
  },

  ayahReference: {
    color: "#79602D",
    fontSize: 11,
    marginTop: 10,
  },

  bottomNav: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: 9,
    paddingHorizontal: 5,
  },

  navItem: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },

  navIcon: {
    width: 43,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },

  activeNavIcon: {
    backgroundColor: "#E5EDE2",
  },

  navLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: "500",
  },

  activeNavLabel: {
    color: COLORS.primary,
    fontWeight: "700",
  },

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
