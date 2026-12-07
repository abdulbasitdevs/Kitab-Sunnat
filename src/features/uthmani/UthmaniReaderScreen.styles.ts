import { StyleSheet } from "react-native";

import { AppFonts, BrandColors } from "../../constants/theme";

export const UTHMANI_COLORS = {
  primary: BrandColors.primary,
  background: "#F5EFDF",
  paper: "#FFFCF2",
  gold: "#B99A50",
  lightGold: "#DED0A5",
  text: "#20251F",
  muted: "#777568",
  heading: "#075541",
};

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    minHeight: 0,
    backgroundColor: "#FFF9EA",
  },

  container: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    backgroundColor: UTHMANI_COLORS.background,
  },

  header: {
    height: 40,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    backgroundColor: "#FFF9EA",
    borderBottomWidth: 1,
    borderBottomColor: "#D8C89B",
  },

  headerLeft: {
    alignItems: "flex-start",
    justifyContent: "center",
  },

  headerCenter: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },

  headerRight: {
    alignItems: "flex-end",
    justifyContent: "center",
  },

  backButton: {
    backgroundColor: "#EDE5D0",
    borderRadius: 4,
    minHeight: 32,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  backText: {
    color: "#064E3B",
    fontSize: 12,
    fontWeight: "600",
  },

  headerTitle: {
    fontFamily: AppFonts.urdu,
    color: "#064E3B",
    fontSize: 16,
    lineHeight: 32,
    textAlign: "center",
  },

  // Zoom controls.

  zoomControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 3,
    paddingVertical: 2,
    backgroundColor: "#F1E8D3",
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#D8C89B",
  },

  zoomLabelButton: {
    minHeight: 28,
    justifyContent: "center",
    paddingHorizontal: 3,
  },

  zoomLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#064E3B",
  },

  zoomButton: {
    width: 28,
    height: 28,
    backgroundColor: "#E1E9DD",
    borderRadius: 3,
    justifyContent: "center",
    alignItems: "center",
  },

  zoomSign: {
    color: "#064E3B",
    fontSize: 19,
    fontWeight: "600",
    lineHeight: 24,
  },

  disabledButton: {
    opacity: 0.4,
  },

  horizontalScroll: {
    flex: 1,
    minHeight: 0,
  },

  listContent: {
    alignItems: "center",
    paddingBottom: 4,
  },

  readerContent: {
    flex: 1,
    minHeight: 0,
  },

  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },

  loadingText: {
    fontSize: 14,
    color: UTHMANI_COLORS.muted,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: UTHMANI_COLORS.primary,
    textAlign: "center",
  },

  errorText: {
    fontSize: 14,
    color: UTHMANI_COLORS.muted,
    textAlign: "center",
    lineHeight: 22,
  },

  retryButton: {
    backgroundColor: UTHMANI_COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
