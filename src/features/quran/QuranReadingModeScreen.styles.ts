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

  /* Quran with Translation */

  translationCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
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

  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.white,
  },

  cardDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: "#D5E6DC",
  },

  divider: {
    height: 1,
    backgroundColor: "#39745F",
    marginVertical: 3,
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

  /* Quran without Translation */

  mushafCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DDD5BD",
    overflow: "hidden",
  },

  mushafHeader: {
    backgroundColor: COLORS.softGold,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 15,
    alignItems: "center",
    gap: 5,
  },

  mushafUrduTitle: {
    fontFamily: AppFonts.urdu,
    fontSize: 23,
    lineHeight: 58,
    color: COLORS.primary,
    textAlign: "center",
    writingDirection: "rtl",
  },

  mushafTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primary,
    textAlign: "center",
  },

  mushafDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
    textAlign: "center",
  },

  mushafRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 13,
    minHeight: 88,
    backgroundColor: COLORS.white,
  },

  mushafDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 14,
  },

  mushafRowContent: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  mushafRowTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
  },

  mushafRowDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
  },

  /* Decorative Mushaf book icons */

  bookCover: {
    width: 47,
    height: 62,
    backgroundColor: COLORS.primary,
    borderRadius: 4,
    padding: 5,
    borderWidth: 1,
    borderColor: "#043B2D",
    overflow: "hidden",
  },

  bookCoverAlternate: {
    backgroundColor: "#28645D",
    borderColor: "#20554F",
  },

  bookBorder: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "center",
  },

  bookDiamond: {
    width: 25,
    height: 25,
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "45deg" }],
  },

  bookNumber: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.lightGold,
    transform: [{ rotate: "-45deg" }],
  },

  bookSpine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 1,
    width: 2,
    backgroundColor: "rgba(0,0,0,0.12)",
  },

  disabledRow: {
    opacity: 0.6,
  },

  unavailableText: {
    fontSize: 11,
    color: COLORS.muted,
  },
});
