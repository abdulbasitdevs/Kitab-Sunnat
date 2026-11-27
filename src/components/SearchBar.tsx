import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { StyleSheet, TextInput, TouchableOpacity, View } from "react-native";

import { BorderRadius, BrandColors } from "../constants/theme";

type SearchBarProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
};

export default function SearchBar({
  value,
  onChangeText,
  placeholder = "Search...",
}: SearchBarProps) {
  return (
    <View style={styles.container}>
      <MaterialCommunityIcons
        name="magnify"
        size={20}
        color={BrandColors.lightGold}
      />

      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#CDE2D8"
        accessibilityLabel={placeholder}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
      />

      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText("")}
          accessibilityLabel="Clear search"
          accessibilityRole="button"
          hitSlop={10}
        >
          <MaterialCommunityIcons
            name="close"
            size={20}
            color={BrandColors.white}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BrandColors.secondary,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 10,
    minHeight: 38,
    marginTop: 5,
    gap: 7,
  },

  input: {
    flex: 1,
    minWidth: 0,
    color: BrandColors.white,
    fontSize: 13,
    paddingVertical: 8,
  },
});
