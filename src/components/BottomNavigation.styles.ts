import { StyleSheet } from "react-native";
import { BrandColors } from "../constants/theme";

export const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: BrandColors.white,
    borderTopWidth: 1,
    borderTopColor: BrandColors.border,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 8,
    flexShrink: 0,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minHeight: 44,
  },
  label: {
    fontSize: 11,
    fontWeight: "500",
    color: BrandColors.muted,
  },
  activeLabel: {
    color: BrandColors.primary,
    fontWeight: "700",
  },
  homeContainer: {
    paddingTop: 8,
    paddingBottom: 9,
    paddingHorizontal: 5,
  },
  homeItem: {
    minHeight: 0,
  },
  homeIcon: {
    width: 43,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  homeActiveIcon: {
    backgroundColor: "#E5EDE2",
  },
});
