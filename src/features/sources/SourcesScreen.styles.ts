import { StyleSheet } from "react-native";
import { BrandColors } from "../../constants/theme";

export const styles = StyleSheet.create({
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

  content: {
    padding: 16,
    paddingBottom: 30,
  },

  heading: {
    fontSize: 24,
    fontWeight: "700",
    color: BrandColors.primary,
    marginBottom: 8,
  },

  description: {
    fontSize: 14,
    lineHeight: 23,
    color: BrandColors.muted,
    marginBottom: 20,
  },

  card: {
    backgroundColor: BrandColors.white,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 14,
    padding: 20,
    marginBottom: 16,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: BrandColors.primary,
    marginBottom: 12,
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    color: BrandColors.muted,
    marginTop: 12,
    marginBottom: 4,
  },

  value: {
    fontSize: 15,
    color: BrandColors.text,
    lineHeight: 24,
  },

  copyright: {
    fontSize: 13,
    color: BrandColors.text,
    lineHeight: 23,
    marginTop: 8,
  },

  link: {
    fontSize: 15,
    fontWeight: "600",
    color: BrandColors.primary,
    textDecorationLine: "underline",
    marginTop: 12,
  },

  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },

  errorText: {
    fontSize: 14,
    color: BrandColors.error,
    textAlign: "center",
  },

  retryButton: {
    backgroundColor: BrandColors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },

  retryText: {
    color: BrandColors.white,
    fontWeight: "600",
  },
});
