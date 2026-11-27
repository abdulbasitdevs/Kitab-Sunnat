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
    paddingBottom: 14,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },

  bismillah: {
    fontFamily: AppFonts.quran,
    fontSize: 26,
    lineHeight: 46,
    color: COLORS.lightGold,
    textAlign: "center",
    marginTop: 8,
  },

  scrollView: {
    flex: 1,
    minHeight: 0,
  },

  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 14,
  },

  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 4,
  },

  description: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 21,
    marginTop: -7,
    marginBottom: 3,
  },

  translationCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    padding: 18,
    gap: 10,
  },

  mushafCard: {
    backgroundColor: COLORS.softGold,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.lightGold,
    padding: 18,
    gap: 10,
  },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 13,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },

  mushafIconBox: {
    backgroundColor: COLORS.lightGold,
  },

  urduTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: AppFonts.urdu,
    fontSize: 23,
    lineHeight: 60,
    color: COLORS.lightGold,
    textAlign: "right",
    writingDirection: "rtl",
  },

  mushafUrduTitle: {
    color: COLORS.primary,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.white,
  },

  mushafTitle: {
    color: COLORS.primary,
  },

  cardDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: "#D5E6DC",
  },

  mushafDescription: {
    color: "#53665C",
  },

  divider: {
    height: 1,
    backgroundColor: "#39745F",
    marginVertical: 3,
  },

  mushafDivider: {
    backgroundColor: COLORS.lightGold,
  },

  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  footerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.lightGold,
  },

  mushafFooterText: {
    color: COLORS.primary,
  },

  formatsRow: {
    flexDirection: "row",
    gap: 8,
    marginVertical: 4,
  },

  formatBox: {
    flex: 1,
    backgroundColor: "#FFFCF5",
    borderWidth: 1,
    borderColor: COLORS.lightGold,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },

  formatNumber: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.primary,
  },

  formatLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: "#79602D",
  },
});
