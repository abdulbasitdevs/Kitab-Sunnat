import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { BrandColors } from "../constants/theme";
import { styles } from "./BottomNavigation.styles";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export type NavigationItem = {
  id: string;
  label: string;
  icon: IconName;
};

type BottomNavigationProps = {
  items: NavigationItem[];
  activeItem: string;
  onSelect: (id: string) => void;
  variant?: "default" | "home";
};

export default function BottomNavigation({
  items,
  activeItem,
  onSelect,
  variant = "default",
}: BottomNavigationProps) {
  const isHome = variant === "home";

  return (
    <View style={[styles.container, isHome && styles.homeContainer]}>
      {items.map((item) => {
        const isActive = activeItem === item.id;
        const icon = (
          <MaterialCommunityIcons
            name={item.icon}
            size={24}
            color={isActive ? BrandColors.primary : BrandColors.muted}
          />
        );

        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.item, isHome && styles.homeItem]}
            activeOpacity={0.7}
            onPress={() => onSelect(item.id)}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: isActive }}
          >
            {isHome ? (
              <View
                style={[styles.homeIcon, isActive && styles.homeActiveIcon]}
              >
                {icon}
              </View>
            ) : (
              icon
            )}
            <Text style={[styles.label, isActive && styles.activeLabel]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
