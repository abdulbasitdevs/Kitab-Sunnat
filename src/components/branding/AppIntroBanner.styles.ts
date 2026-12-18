import { StyleSheet } from "react-native";

import { AppFonts, BrandColors as COLORS } from "../../constants/theme";
export const styles = StyleSheet.create({
  // ==========================================
  // BANNER CONTAINER
  // ==========================================

  container: {
    width: "100%",
    flexShrink: 0,
    position: "relative",
    backgroundColor: COLORS.primary,
    overflow: "hidden",
  },

  decorativeBackground: {
    ...StyleSheet.absoluteFill,
  },

  content: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingTop: 0,
    paddingBottom: 10,
  },
  compactContent: {
    paddingTop: 0,
    paddingBottom: 8,
  },
  // ==========================================
  // ENGLISH TITLE
  // ==========================================

  englishTitle: {
    color: COLORS.background,
    fontSize: 27,
    fontWeight: "700",
    letterSpacing: 0.3,
    textAlign: "center",
    marginTop: 0,
  },

  // ==========================================
  // URDU TITLE
  // ==========================================

  urduTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },

  urduTitle: {
    fontFamily: AppFonts.urdu,
    fontSize: 24,
    lineHeight: 48,
    color: COLORS.lightGold,
    textAlign: "center",
    writingDirection: "rtl",
  },

  titleDecoration: {
    width: 30,
    height: 1,
    backgroundColor: COLORS.gold,
    opacity: 0.85,
  },

  // ==========================================
  // INTRO TAGLINE
  // ==========================================

  taglineContainer: {
    backgroundColor: COLORS.lightGold,
    borderRadius: 30,
    paddingHorizontal: 14,
    paddingVertical: 6,
    maxWidth: "100%",
  },
  compactTaglineContainer: {
    marginTop: 8,
    paddingVertical: 5,
  },
  tagline: {
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 17,
    textAlign: "center",
    color: COLORS.primary,
  },
});
