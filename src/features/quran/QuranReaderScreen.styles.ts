import { StyleSheet } from "react-native";
import { BrandColors } from "../../constants/theme";

export const styles = StyleSheet.create({
  // MAIN SCREEN

  safeArea: {
    flex: 1,
    backgroundColor: BrandColors.primary,
  },

  container: {
    flex: 1,
    backgroundColor: BrandColors.background,
  },

  header: {
    backgroundColor: BrandColors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  // QURAN READING LIST

  list: {
    flex: 1,
  },

  listContent: {
    padding: 16,
    paddingBottom: 30,
  },

  // SURAH AND PARAH INFORMATION

  surahInfoCard: {
    backgroundColor: BrandColors.primary,
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BrandColors.gold,
  },

  surahArabic: {
    fontFamily: "AmiriQuran_400Regular",
    fontSize: 36,
    lineHeight: 65,
    color: BrandColors.lightGold,
    textAlign: "center",
    writingDirection: "rtl",
  },

  surahEnglish: {
    fontSize: 22,
    fontWeight: "700",
    color: BrandColors.white,
    marginTop: 4,
    textAlign: "center",
  },

  surahMeaning: {
    fontSize: 14,
    color: BrandColors.lightGold,
    marginTop: 6,
    textAlign: "center",
  },

  surahMeta: {
    fontSize: 13,
    color: BrandColors.white,
    marginTop: 14,
    textAlign: "center",
  },

  parahRange: {
    fontSize: 13,
    color: BrandColors.lightGold,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 22,
  },

  // SURAH DIVIDER INSIDE PARAH

  surahDivider: {
    backgroundColor: BrandColors.lightGreen,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
    marginTop: 8,
    alignItems: "center",
  },

  surahDividerArabic: {
    fontFamily: "AmiriQuran_400Regular",
    fontSize: 28,
    lineHeight: 50,
    color: BrandColors.primary,
    textAlign: "center",
    writingDirection: "rtl",
  },

  surahDividerEnglish: {
    fontSize: 15,
    fontWeight: "600",
    color: BrandColors.primary,
    textAlign: "center",
  },

  // LOADING AND ERROR STATES

  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },

  loadingText: {
    fontSize: 14,
    color: BrandColors.muted,
    textAlign: "center",
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: BrandColors.error,
    textAlign: "center",
  },

  errorText: {
    fontSize: 14,
    color: BrandColors.muted,
    textAlign: "center",
    lineHeight: 22,
  },

  retryButton: {
    backgroundColor: BrandColors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 8,
  },

  retryButtonText: {
    color: BrandColors.white,
    fontSize: 14,
    fontWeight: "600",
  },

  // SOURCES AND CREDITS

  sourceContainer: {
    paddingVertical: 20,
    paddingHorizontal: 10,
    alignItems: "center",
  },

  sourceLink: {
    fontSize: 12,
    color: BrandColors.primary,
    textDecorationLine: "underline",
    marginTop: 6,
  },
});
