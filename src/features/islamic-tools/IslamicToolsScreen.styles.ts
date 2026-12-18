import { StyleSheet } from "react-native";

import { AppFonts, BrandColors as COLORS } from "../../constants/theme";

export const styles = StyleSheet.create({
  // ==========================================
  // SCREEN
  // ==========================================

  safeArea: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ==========================================
  // HEADER
  // ==========================================

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },

  headerCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: COLORS.white,
    textAlign: "center",
  },

  headerUrdu: {
    fontFamily: AppFonts.urdu,
    fontSize: 17,
    lineHeight: 34,
    color: COLORS.lightGold,
    writingDirection: "rtl",
    textAlign: "center",
  },

  headerSpacer: {
    width: 44,
  },

  // ==========================================
  // SCROLL CONTENT
  // ==========================================

  scrollContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 30,
    gap: 12,
  },

  // ==========================================
  // TOOL CARDS
  // ==========================================

  toolRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "stretch",
  },

  toolCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 150,
    borderRadius: 16,
    paddingHorizontal: 6,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },

  primaryCard: {
    backgroundColor: COLORS.primary,
  },

  secondaryCard: {
    backgroundColor: COLORS.secondary,
  },

  iconContainer: {
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },

  toolTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.white,
    textAlign: "center",
    lineHeight: 22,
  },

  toolUrdu: {
    fontFamily: AppFonts.urdu,
    fontSize: 16,
    lineHeight: 34,
    color: COLORS.lightGold,
    textAlign: "center",
    writingDirection: "rtl",
    marginTop: 2,
  },

  // ==========================================
  // DOCUMENT LIST
  // ==========================================

  documentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },

  documentIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },

  documentContent: {
    flex: 1,
    minWidth: 0,
  },

  documentTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primary,
  },

  documentUrdu: {
    fontFamily: AppFonts.urdu,
    fontSize: 16,
    lineHeight: 34,
    color: COLORS.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  documentStatus: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  // ==========================================
  // FEATURE PLACEHOLDER
  // ==========================================

  pendingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 60,
  },

  pendingIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  pendingTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primary,
    textAlign: "center",
  },

  pendingText: {
    fontSize: 14,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 8,
  },
});
