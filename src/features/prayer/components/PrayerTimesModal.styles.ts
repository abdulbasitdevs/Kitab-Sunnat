import { StyleSheet } from "react-native";

import { BrandColors as COLORS } from "../../../constants/theme";

export const styles = StyleSheet.create({
  // ==========================================
  // MODAL LAYOUT
  // ==========================================

  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.50)",
  },

  backdrop: {
    ...StyleSheet.absoluteFill,
  },

  modalCard: {
    width: "100%",
    maxWidth: 600,
    maxHeight: "92%",
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
  },

  scrollView: {
    flexGrow: 0,
    flexShrink: 1,
  },

  // ==========================================
  // HEADER
  // ==========================================

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },

  handle: {
    width: 36,
    height: 4,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.35)",
    alignSelf: "center",
    marginBottom: 16,
  },

  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  headerTitleSection: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.white,
  },

  headerSubtitle: {
    fontSize: 12,
    color: "#CDE2D8",
    marginTop: 5,
  },

  closeButton: {
    width: 44,
    height: 44,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 20,
  },

  locationText: {
    flex: 1,
    color: COLORS.lightGold,
    fontSize: 14,
    fontWeight: "600",
  },

  dateText: {
    fontSize: 12,
    color: "#CDE2D8",
    marginTop: 6,
    marginLeft: 26,
  },

  // ==========================================
  // PRAYER LIST
  // ==========================================

  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },

  prayerRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 12,
    minHeight: 68,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },

  selectedRow: {
    backgroundColor: COLORS.lightGreen,
    borderColor: COLORS.primary,
  },

  prayerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },

  selectedPrayerIcon: {
    backgroundColor: COLORS.primary,
  },

  prayerNameSection: {
    flex: 1,
    minWidth: 0,
  },

  prayerName: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
  },

  upcomingLabel: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: "500",
    marginTop: 4,
  },

  prayerTime: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "600",
  },

  // ==========================================
  // SELECTED PRAYER DETAILS
  // ==========================================

  detailsCard: {
    backgroundColor: COLORS.softGold,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E7DBC0",
    marginTop: 4,
  },

  detailsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  detailsTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primary,
  },

  detailsDescription: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 21,
    marginTop: 8,
  },

  detailsDivider: {
    height: 1,
    backgroundColor: "#E2D6BA",
    marginVertical: 12,
  },

  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 8,
    gap: 14,
  },

  detailLabel: {
    flex: 1,
    fontSize: 12,
    color: "#79602D",
    lineHeight: 19,
  },

  detailValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.text,
    textAlign: "right",
    lineHeight: 19,
  },

  // ==========================================
  // FOOTER
  // ==========================================

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },

  footerText: {
    flexShrink: 1,
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 18,
    textAlign: "center",
  },
});
