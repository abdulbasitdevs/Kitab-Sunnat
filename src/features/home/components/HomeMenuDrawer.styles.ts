import { StyleSheet } from "react-native";

import { AppFonts, BrandColors as COLORS } from "../../../constants/theme";
export const styles = StyleSheet.create({
  // ==========================================
  // DRAWER OVERLAY
  // ==========================================

  overlay: {
    flex: 1,
    alignItems: "center",
  },

  animatedBackdrop: {
    ...StyleSheet.absoluteFill,

    backgroundColor: "#000000",
  },

  overlayContent: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    position: "relative",
  },

  backdrop: {
    ...StyleSheet.absoluteFill,
  },

  // ==========================================
  // DRAWER CONTAINER
  // ==========================================

  drawer: {
    width: "84%",
    maxWidth: 340,
    height: "100%",

    backgroundColor: COLORS.background,

    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,

    overflow: "hidden",

    elevation: 16,

    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 16,

    shadowOffset: {
      width: 4,
      height: 0,
    },
  },

  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ==========================================
  // BRAND HEADER
  // ==========================================

  header: {
    position: "relative",

    backgroundColor: COLORS.primary,

    alignItems: "center",
    justifyContent: "center",

    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 14,
  },

  closeButton: {
    position: "absolute",

    top: 8,
    right: 10,

    width: 34,
    height: 34,

    borderRadius: 17,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: "rgba(255,255,255,0.08)",

    zIndex: 2,
  },

  appName: {
    fontSize: 23,
    fontWeight: "700",
    lineHeight: 30,

    color: COLORS.white,

    textAlign: "center",

    marginTop: 3,
  },

  appNameUrdu: {
    fontFamily: AppFonts.urdu,

    fontSize: 23,
    lineHeight: 48,

    color: COLORS.lightGold,

    textAlign: "center",
    writingDirection: "rtl",
  },

  tagline: {
    fontSize: 10,
    fontWeight: "500",
    lineHeight: 17,

    color: COLORS.lightGold,

    textAlign: "center",
  },

  goldDivider: {
    height: 3,
    backgroundColor: COLORS.gold,
  },

  // ==========================================
  // SCROLLABLE MENU CONTENT
  // ==========================================

  scroll: {
    flex: 1,
    minHeight: 0,
  },

  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 16,
  },

  // ==========================================
  // MENU SECTIONS
  // ==========================================

  section: {
    width: "100%",
  },

  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,

    color: COLORS.muted,

    marginBottom: 6,
    marginLeft: 5,
  },

  sectionDivider: {
    height: 1,

    backgroundColor: COLORS.border,

    marginTop: 12,
    marginBottom: 14,
  },

  // ==========================================
  // MENU ITEM ROW
  // ==========================================

  menuRow: {
    flexDirection: "row",
    alignItems: "center",

    minHeight: 46,

    paddingHorizontal: 5,
    paddingVertical: 5,

    borderRadius: 8,

    gap: 8,
  },

  pressedRow: {
    backgroundColor: COLORS.lightGreen,
  },

  menuIcon: {
    width: 27,
    height: 30,

    alignItems: "center",
    justifyContent: "center",
  },

  // ==========================================
  // MENU LABELS
  // ==========================================

  menuTitle: {
    flex: 1,
    minWidth: 0,

    fontSize: 13,
    fontWeight: "500",
    lineHeight: 20,

    color: COLORS.text,
  },

  menuTitleUrdu: {
    flexShrink: 1,
    maxWidth: "42%",

    fontFamily: AppFonts.urdu,

    fontSize: 12,
    lineHeight: 29,

    color: COLORS.muted,

    textAlign: "right",
    writingDirection: "rtl",
  },

  // ==========================================
  // FIXED DRAWER FOOTER
  // ==========================================

  footer: {
    alignItems: "center",

    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,

    borderTopWidth: 1,
    borderTopColor: COLORS.border,

    backgroundColor: COLORS.background,
  },

  footerAppName: {
    fontSize: 13,
    fontWeight: "700",

    color: COLORS.primary,

    textAlign: "center",
  },

  versionText: {
    fontSize: 11,
    lineHeight: 18,

    color: COLORS.muted,

    marginTop: 3,
  },
  // ==========================================
  // DEVELOPER CREDIT
  // ==========================================

  developerCreditContainer: {
    alignItems: "center",

    marginTop: 6,
    marginBottom: 3,

    gap: 2,
  },

  developerCreditLabel: {
    fontSize: 10,
    lineHeight: 16,

    color: COLORS.muted,

    textAlign: "center",
  },

  developerCreditName: {
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 20,

    color: COLORS.primary,

    textAlign: "center",
  },
  offlineRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",

    gap: 5,

    marginTop: 5,
  },

  offlineText: {
    fontSize: 10,

    color: COLORS.secondary,
  },
});
