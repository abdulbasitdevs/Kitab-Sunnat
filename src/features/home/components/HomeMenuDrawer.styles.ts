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
  // COMPACT DRAWER HEADER
  // ==========================================

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",

    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 2,
  },

  closeButton: {
    width: 32,
    height: 32,

    borderRadius: 16,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: COLORS.lightGreen,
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
    paddingTop: 0,
    paddingBottom: 12,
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
  // COMPACT DEVELOPER FOOTER
  // ==========================================

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    paddingHorizontal: 12,
    paddingVertical: 10,

    gap: 6,

    borderTopWidth: 1,
    borderTopColor: COLORS.border,

    backgroundColor: COLORS.background,
  },

  developerCreditLabel: {
    flexShrink: 1,

    fontSize: 10,
    lineHeight: 16,

    color: COLORS.muted,
  },

  developerCreditName: {
    flexShrink: 1,

    fontSize: 11,
    fontWeight: "700",
    lineHeight: 16,

    color: COLORS.primary,

    textAlign: "right",
  },
});
