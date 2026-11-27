import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { BrandColors } from "../constants/theme";

type AppHeaderProps = {
  title: string;
  arabicTitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  onSettingsPress?: () => void;
};

export default function AppHeader({
  title,
  arabicTitle,
  showBack = true,
  onBack,
  onSettingsPress,
}: AppHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <View style={styles.container}>
      {showBack && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.title}>{title}</Text>

      {arabicTitle && <Text style={styles.arabicTitle}>{arabicTitle}</Text>}

      {onSettingsPress && (
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={onSettingsPress}
          accessibilityLabel="Reading settings"
          accessibilityRole="button"
          activeOpacity={0.7}
        >
          <Ionicons
            name="settings-outline"
            size={22}
            color={BrandColors.lightGold}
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
    justifyContent: "space-between",
    gap: 8,
    minHeight: 40,
  },

  backButton: {
    paddingVertical: 8,
    paddingRight: 10,
  },

  backText: {
    fontSize: 13,
    fontWeight: "600",
    color: BrandColors.lightGold,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    color: BrandColors.white,
  },

  arabicTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: BrandColors.lightGold,
  },

  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BrandColors.secondary,
  },
});
