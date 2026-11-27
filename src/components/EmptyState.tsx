import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BrandColors } from "../constants/theme";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description: string;
};

export default function EmptyState({
  icon,
  title,
  description,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <MaterialCommunityIcons
        name={icon}
        size={55}
        color={BrandColors.primary}
      />

      <Text style={styles.title}>{title}</Text>

      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    color: BrandColors.primary,
    marginTop: 18,
  },

  description: {
    fontSize: 14,
    color: BrandColors.muted,
    textAlign: "center",
    marginTop: 12,
  },
});
