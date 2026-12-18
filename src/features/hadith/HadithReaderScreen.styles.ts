import { StyleSheet } from "react-native";

import { BrandColors as COLORS } from "../../constants/theme";

export const readerStyles = StyleSheet.create({
  // ==========================================
  // COMPACT HADITH READER
  // ==========================================

  readerContent: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 10,
    paddingTop: 0,
  },

  readerToolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 4,
    marginBottom: 4,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingRight: 12,
    gap: 5,
  },

  backText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },

  notice: {
    backgroundColor: COLORS.lightGreen,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  noticeText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primary,
  },

  listFooter: {
    paddingVertical: 16,
    alignItems: "center",
    gap: 10,
  },

  footerText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: "center",
  },

  loadMoreButton: {
    backgroundColor: COLORS.lightGreen,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },

  loadMoreText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primary,
  },

  modalReference: {
    fontSize: 13,
    color: COLORS.muted,
  },

  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: 9,
    padding: 13,
    minHeight: 46,
    gap: 10,
  },

  optionText: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.text,
  },

  closeButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 9,
    padding: 12,
    alignItems: "center",
  },

  closeText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "600",
  },
});
