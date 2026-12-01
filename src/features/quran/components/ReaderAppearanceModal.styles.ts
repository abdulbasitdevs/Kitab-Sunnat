import { StyleSheet } from "react-native";

const URDU_FONT = "NotoNastaliqUrdu_400Regular";

export const styles = StyleSheet.create({
  // ==========================================
  // MODAL OVERLAY
  // ==========================================

  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
  },

  backdrop: {
    ...StyleSheet.absoluteFill,
  },

  // ==========================================
  // BOTTOM SHEET
  // ==========================================

  sheet: {
    width: "100%",
    maxWidth: 620,

    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,

    marginBottom: 16,

    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,

    elevation: 12,

    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 20,

    shadowOffset: {
      width: 0,
      height: -5,
    },
  },

  handle: {
    width: 36,
    height: 4,

    borderRadius: 10,

    alignSelf: "center",

    marginBottom: 16,
  },

  // ==========================================
  // HEADER
  // ==========================================

  header: {
    flexDirection: "row",
    alignItems: "center",

    gap: 10,

    paddingBottom: 14,

    borderBottomWidth: 1,
  },

  headerIcon: {
    width: 38,
    height: 38,

    borderRadius: 10,

    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    flex: 1,

    fontSize: 16,
    fontWeight: "700",
    lineHeight: 23,
  },

  closeButton: {
    width: 32,
    height: 32,

    borderRadius: 16,

    alignItems: "center",
    justifyContent: "center",
  },

  // ==========================================
  // APPEARANCE OPTIONS
  // ==========================================

  optionsRow: {
    flexDirection: "row",

    gap: 10,

    marginTop: 18,
    marginBottom: 18,
  },

  optionCard: {
    flex: 1,

    minWidth: 0,

    borderWidth: 2,
    borderRadius: 14,

    alignItems: "center",
    justifyContent: "center",

    paddingHorizontal: 6,
    paddingVertical: 14,

    gap: 6,
  },

  pressedCard: {
    opacity: 0.75,
  },

  // ==========================================
  // APPEARANCE ICON
  // ==========================================

  optionIcon: {
    width: 44,
    height: 44,

    borderRadius: 12,

    alignItems: "center",
    justifyContent: "center",

    marginBottom: 3,
  },

  // ==========================================
  // APPEARANCE LABELS
  // ==========================================

  optionName: {
    fontSize: 14,
    fontWeight: "600",

    textAlign: "center",
  },

  optionUrdu: {
    fontFamily: URDU_FONT,

    fontSize: 13,
    lineHeight: 28,

    textAlign: "center",
    writingDirection: "rtl",
  },

  // ==========================================
  // RESET BUTTON
  // ==========================================

  resetButton: {
    flexDirection: "row",

    alignItems: "center",
    justifyContent: "center",

    gap: 8,

    minHeight: 44,

    borderWidth: 1,
    borderRadius: 10,

    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  resetText: {
    fontSize: 13,
    fontWeight: "600",
  },

  // ==========================================
  // INFORMATION FOOTER
  // ==========================================

  footerNote: {
    fontSize: 11,
    lineHeight: 18,

    textAlign: "center",

    marginTop: 14,

    paddingHorizontal: 8,
  },
});
