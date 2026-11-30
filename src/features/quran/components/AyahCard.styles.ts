import { StyleSheet } from "react-native";
import { BrandColors } from "../../../constants/theme";

export const styles = StyleSheet.create({
  // ==========================================
  // AYAH CARD
  // ==========================================

  card: {
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
  },

  // ==========================================
  // AYAH HEADER
  // ==========================================

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  ayahNumberBadge: {
    minWidth: 40,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: BrandColors.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },

  ayahNumber: {
    fontSize: 13,
    fontWeight: "700",
    color: BrandColors.primary,
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  reference: {
    fontSize: 12,
    color: BrandColors.muted,
  },

  menuButton: {
    minWidth: 40,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },

  // ==========================================
  // ORIGINAL ARABIC QURAN
  // ==========================================

  arabicText: {
    fontFamily: "AmiriQuran_400Regular",
    fontSize: 30,
    lineHeight: 65,
    color: BrandColors.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  divider: {
    height: 1,
    backgroundColor: BrandColors.border,
    marginVertical: 16,
  },

  // ==========================================
  // URDU TRANSLATION
  // ==========================================

  urduTranslation: {
    fontFamily: "NotoNastaliqUrdu_400Regular",
    fontSize: 18,
    lineHeight: 42,
    color: BrandColors.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  // ==========================================
  // ENGLISH TRANSLATION
  // ==========================================

  englishTranslation: {
    fontSize: 16,
    lineHeight: 28,
    color: BrandColors.text,
    textAlign: "left",
  },

  // ==========================================
  // TAFSEER ACTIONS
  // ==========================================

  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 16,
  },

  tafseerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
  },

  tafseerButtonActive: {
    backgroundColor: BrandColors.lightGreen,
    borderColor: BrandColors.primary,
  },

  tafseerButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: BrandColors.primary,
  },

  // ==========================================
  // TAFSEER CONTAINER
  // ==========================================

  tafseerContainer: {
    backgroundColor: BrandColors.softGold,
    borderRadius: 10,
    padding: 16,
    marginTop: 14,
  },

  tafseerNote: {
    width: "100%",
  },

  // ==========================================
  // ORIGINAL TAFSEER REFERENCE NUMBER
  // ==========================================

  tafseerReference: {
    fontFamily: "NotoNastaliqUrdu_400Regular",
    fontSize: 15,
    lineHeight: 34,
    color: BrandColors.primary,
    textAlign: "right",
    writingDirection: "rtl",
    marginBottom: 8,
  },

  // ==========================================
  // ORIGINAL TAFSEER TEXT
  // ==========================================

  tafseerText: {
    fontFamily: "NotoNastaliqUrdu_400Regular",
    fontSize: 17,
    lineHeight: 40,
    color: BrandColors.text,
    textAlign: "right",
    writingDirection: "rtl",
  },

  tafseerDivider: {
    height: 1,
    backgroundColor: BrandColors.border,
    marginVertical: 18,
  },

  // ==========================================
  // TAFSEER LOADING AND ERROR STATES
  // ==========================================

  tafseerStatus: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 10,
  },

  tafseerLoadingText: {
    fontSize: 13,
    lineHeight: 22,
    color: BrandColors.muted,
    textAlign: "center",
  },

  tafseerErrorText: {
    fontSize: 13,
    lineHeight: 22,
    color: "#B45309",
    textAlign: "center",
  },

  tafseerRetryButton: {
    alignSelf: "center",
    backgroundColor: BrandColors.white,
    marginTop: 6,
  },

  // ==========================================
  // NO DIRECT TAFSEER NOTE
  // ==========================================

  unavailableText: {
    fontFamily: "NotoNastaliqUrdu_400Regular",
    fontSize: 15,
    lineHeight: 36,
    color: BrandColors.muted,
    textAlign: "center",
    writingDirection: "rtl",
    paddingVertical: 6,
  },
});
