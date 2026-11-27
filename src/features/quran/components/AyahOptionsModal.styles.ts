import { StyleSheet } from "react-native";

import { BrandColors } from "../../../constants/theme";

const URDU_FONT = "NotoNastaliqUrdu_400Regular";

export const styles = StyleSheet.create({
  // MODAL BACKGROUND

  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    backgroundColor: "rgba(10, 30, 22, 0.48)",
  },

  backdrop: {
    ...StyleSheet.absoluteFill,
  },

  // BOTTOM SHEET

  sheet: {
    width: "100%",
    maxWidth: 620,
    maxHeight: "88%",
    backgroundColor: BrandColors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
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
    width: 38,
    height: 4,
    borderRadius: 10,
    backgroundColor: "#CFD8D1",
    alignSelf: "center",
    marginBottom: 20,
  },

  // HEADER

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.border,
  },

  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: BrandColors.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitles: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: BrandColors.primary,
    textAlign: "left",
  },

  urduTitle: {
    flex: 1,
    fontFamily: URDU_FONT,
    fontSize: 16,
    lineHeight: 34,
    color: BrandColors.primary,
    textAlign: "right",
    writingDirection: "rtl",
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: BrandColors.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },

  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BrandColors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  // AYAH REFERENCE

  referenceCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: BrandColors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 14,
    gap: 12,
  },

  referenceEnglish: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    color: BrandColors.muted,
  },

  referenceUrdu: {
    flex: 1,
    fontFamily: URDU_FONT,
    fontSize: 15,
    lineHeight: 30,
    color: BrandColors.primary,
    textAlign: "right",
  },

  // SCROLLABLE CONTENT

  scrollContent: {
    paddingTop: 10,
    paddingBottom: 4,
  },

  // OPTION ROWS

  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 76,
    paddingVertical: 12,
    paddingHorizontal: 2,
    borderRadius: 12,
  },

  pressedRow: {
    backgroundColor: BrandColors.background,
  },

  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  translationIcon: {
    backgroundColor: BrandColors.lightGreen,
  },

  tafseerIcon: {
    backgroundColor: BrandColors.softGold,
  },

  resetIcon: {
    backgroundColor: BrandColors.background,
  },

  optionContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  optionTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: BrandColors.text,
    textAlign: "left",
    lineHeight: 21,
  },

  optionUrdu: {
    flex: 1,
    fontFamily: URDU_FONT,
    fontSize: 15,
    lineHeight: 32,
    color: BrandColors.secondary,
    textAlign: "right",
    writingDirection: "rtl",
  },

  divider: {
    height: 1,
    backgroundColor: BrandColors.border,
  },

  // SOURCE SELECTION LIST

  // SOURCE SELECTION LIST

  selectionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 76,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BrandColors.border,
    backgroundColor: BrandColors.white,
  },

  selectedRow: {
    backgroundColor: BrandColors.lightGreen,
    borderColor: BrandColors.primary,
  },

  disabledRow: {
    opacity: 0.75,
  },

  selectionCircle: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#B4BDB6",
    backgroundColor: "transparent",
    flexShrink: 0,
  },

  selectionCircleActive: {
    backgroundColor: BrandColors.primary,
    borderColor: BrandColors.primary,
  },

  selectionContent: {
    flex: 1,
  },

  sourceNameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  selectionName: {
    fontFamily: URDU_FONT,
    fontSize: 17,
    lineHeight: 38,
    color: BrandColors.text,
    writingDirection: "rtl",
  },

  translatorName: {
    flex: 1,
    textAlign: "right",
  },

  tafseerBookName: {
    flex: 1,
    textAlign: "left",
    fontSize: 16,
  },

  authorName: {
    flex: 1,
    fontFamily: URDU_FONT,
    fontSize: 14,
    lineHeight: 34,
    textAlign: "right",
    writingDirection: "rtl",
    color: BrandColors.secondary,
  },

  selectedText: {
    color: BrandColors.primary,
  },

  availabilityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  availabilityText: {
    flex: 1,
    fontSize: 10,
    color: BrandColors.muted,
    textAlign: "left",
  },

  availabilityUrdu: {
    flex: 1,
    fontFamily: URDU_FONT,
    fontSize: 11,
    lineHeight: 26,
    color: BrandColors.muted,
    textAlign: "right",
  },

  // INFORMATION FOOTER

  footerNote: {
    textAlign: "center",
    color: BrandColors.muted,
    fontSize: 13,
    paddingVertical: 16,
  },
});
