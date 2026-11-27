import { StyleSheet } from "react-native";
import { BrandColors as COLORS } from "../../constants/theme";

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },

  container: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    backgroundColor: COLORS.background,
  },

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },

  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 14,
  },

  heading: {
    fontSize: 21,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 8,
  },

  description: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 21,
    marginBottom: 8,
  },

  formatCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  selectedCard: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.lightGreen,
  },

  iconBox: {
    width: 65,
    height: 78,
    backgroundColor: COLORS.softGold,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  cardContent: {
    flex: 1,
    minWidth: 0,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primary,
  },

  cardSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.text,
    marginTop: 5,
  },

  cardDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    marginTop: 5,
  },

  notice: {
    backgroundColor: COLORS.softGold,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.text,
  },
});
