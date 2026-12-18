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

  modalCard: {
    width: "100%",
    maxWidth: 600,
    maxHeight: "92%",
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },

  scrollView: {
    flexGrow: 0,
    flexShrink: 1,
  },

  content: {
    padding: 14,
    paddingBottom: 26,
    gap: 12,
  },

  // ==========================================
  // MODAL HEADER
  // ==========================================

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    gap: 12,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },

  headerInfo: {
    flex: 1,
    minWidth: 0,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.white,
  },

  headerSubtitle: {
    fontSize: 11,
    color: COLORS.lightGold,
    marginTop: 3,
  },

  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },

  // ==========================================
  // PRAYER TIME CARD
  // ==========================================

  prayerTimeCard: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: "#477C67",
    padding: 12,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  prayerTimeInfo: {
    flex: 1,
  },

  prayerTimeLabel: {
    color: COLORS.lightGold,
    fontSize: 11,
  },

  prayerTimeValue: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: "700",
    marginTop: 4,
  },

  automaticLabel: {
    color: COLORS.lightGold,
    fontSize: 11,
    fontWeight: "500",
  },

  // ==========================================
  // SETTINGS CARDS
  // ==========================================

  settingsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
  },

  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
  },

  settingInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  sectionTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "700",
  },

  settingLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "500",
  },

  settingDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 3,
  },

  // ==========================================
  // WEEKLY DAYS SELECTION
  // ==========================================

  daysRow: {
    flexDirection: "row",
    gap: 4,
  },

  dayButton: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    gap: 6,
  },

  selectedDayButton: {
    backgroundColor: COLORS.lightGreen,
    borderColor: "#B8CCBD",
  },

  dayLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.muted,
  },

  selectedDayLabel: {
    color: COLORS.primary,
  },

  // ==========================================
  // RADIO OPTIONS
  // ==========================================

  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 38,
    gap: 10,
  },

  optionLabel: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
  },

  // ==========================================
  // ALARM SOUND
  // ==========================================

  soundValue: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.primary,
  },

  // ==========================================
  // DISABLED ALARM STATE
  // ==========================================

  disabledState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 26,
    paddingHorizontal: 12,
    gap: 8,
  },

  disabledTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.muted,
  },

  disabledDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    textAlign: "center",
  },

  // ==========================================
  // VALIDATION
  // ==========================================

  errorText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.error,
  },

  // ==========================================
  // SAVE AND RESET BUTTONS
  // ==========================================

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

  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },

  resetButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },

  pressed: {
    opacity: 0.75,
  },

  // ==========================================
  // FOOTER
  // ==========================================

  footerText: {
    fontSize: 11,
    lineHeight: 18,
    color: COLORS.muted,
    textAlign: "center",
    paddingHorizontal: 8,
  },
});
