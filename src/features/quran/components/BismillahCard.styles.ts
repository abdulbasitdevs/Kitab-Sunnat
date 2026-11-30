import { StyleSheet } from "react-native";
import { BrandColors } from "../../../constants/theme";

export const styles = StyleSheet.create({
  container: {
    backgroundColor: BrandColors.lightGreen,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 18,
    marginBottom: 16,
    alignItems: "center",
    gap: 8,
  },

  arabicText: {
    fontFamily: "AmiriQuran_400Regular",
    fontSize: 32,
    lineHeight: 60,
    color: BrandColors.primary,
    textAlign: "center",
    writingDirection: "rtl",
  },

  translationText: {
    width: "100%",
    fontSize: 17,
    lineHeight: 32,
    color: BrandColors.primary,
    textAlign: "center",
  },

  urduTranslation: {
    fontFamily: "NotoNastaliqUrdu_400Regular",
    writingDirection: "rtl",
    lineHeight: 40,
  },

  englishTranslation: {
    writingDirection: "ltr",
  },
});
