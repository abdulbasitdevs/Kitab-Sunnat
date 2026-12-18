import { StyleSheet } from "react-native";

import { BrandColors as COLORS } from "../../../constants/theme";

export const styles = StyleSheet.create({
  // ==========================================
  // MODAL LAYOUT
  // ==========================================

  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.50)",
    padding: 14,
  },

  backdrop: {
    ...StyleSheet.absoluteFill,
  },

  modalCard: {
    width: "100%",
    maxWidth: 600,
    height: "88%",
    maxHeight: 760,
    backgroundColor: COLORS.background,
    borderRadius: 20,
    overflow: "hidden",
  },

  // ==========================================
  // HEADER
  // ==========================================

  header: {
    backgroundColor: COLORS.primary,
    padding: 16,
    gap: 12,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
  },

  headerInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  headerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "700",
  },

  headerSubtitle: {
    color: COLORS.lightGold,
    fontSize: 11,
    lineHeight: 17,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },

  // ==========================================
  // CURRENT SAVED LOCATION
  // ==========================================

  currentLocationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.lightGreen,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
  },

  currentLocationInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  currentLocationLabel: {
    fontSize: 11,
    color: COLORS.muted,
  },

  currentLocationName: {
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: "700",
  },

  currentLocationRegion: {
    fontSize: 11,
    color: COLORS.muted,
  },

  // ==========================================
  // CONTENT AREA
  // ==========================================

  content: {
    flex: 1,
    minHeight: 0,
    padding: 14,
    gap: 12,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },

  countryLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "500",
  },

  // ==========================================
  // SEARCH INPUT
  // ==========================================

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
    gap: 8,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 8,
  },

  clearSearchButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },

  resultCount: {
    color: COLORS.muted,
    fontSize: 11,
  },

  // ==========================================
  // CITY LIST
  // ==========================================

  cityList: {
    flex: 1,
    minHeight: 0,
  },

  cityListContent: {
    gap: 6,
    paddingBottom: 8,
  },

  emptyListContent: {
    flexGrow: 1,
    justifyContent: "center",
  },

  cityRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    gap: 10,
  },

  selectedCityRow: {
    backgroundColor: COLORS.lightGreen,
    borderColor: COLORS.primary,
  },

  cityIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },

  cityInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  cityName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "600",
  },

  selectedCityName: {
    color: COLORS.primary,
    fontWeight: "700",
  },

  cityRegion: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 16,
  },

  // ==========================================
  // CITY NOT FOUND
  // ==========================================

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 10,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    backgroundColor: COLORS.lightGreen,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.primary,
    textAlign: "center",
  },

  emptyDescription: {
    fontSize: 12,
    lineHeight: 20,
    color: COLORS.muted,
    textAlign: "center",
  },

  viewAllButton: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },

  viewAllButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "600",
  },

  // ==========================================
  // LOADING AND ERROR STATES
  // ==========================================

  loadingState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 12,
  },

  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },

  errorText: {
    flex: 1,
    color: COLORS.error,
    fontSize: 12,
    lineHeight: 18,
  },

  // ==========================================
  // FOOTER AND SAVE BUTTON
  // ==========================================

  footer: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 14,
    gap: 10,
  },

  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    minHeight: 48,
    gap: 8,
  },

  saveButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },

  disabledButton: {
    opacity: 0.5,
  },

  pressed: {
    opacity: 0.75,
  },

  offlineInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  offlineText: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: "center",
  },
});
