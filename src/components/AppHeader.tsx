import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { BrandColors } from "../constants/theme";

import {
  DEFAULT_READER_APPEARANCE,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "../features/quran/readerAppearance";

// ==========================================
// APP HEADER PROPS
// ==========================================

type AppHeaderProps = {
  title: string;

  arabicTitle?: string;

  showBack?: boolean;

  appearance?: ReaderAppearance;

  onBack?: () => void;

  onSettingsPress?: () => void;
};

// ==========================================
// APP HEADER
// ==========================================

export default function AppHeader({
  title,

  arabicTitle,

  showBack = true,

  appearance = DEFAULT_READER_APPEARANCE,

  onBack,

  onSettingsPress,
}: AppHeaderProps) {
  const router = useRouter();

  // ========================================
  // CURRENT APPEARANCE
  // ========================================

  const colors = getReaderAppearanceColors(appearance);

  // ========================================
  // BACK NAVIGATION
  // ========================================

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

  // ========================================
  // HEADER UI
  // ========================================

  return (
    <View style={styles.container}>
      {/* BACK BUTTON */}

      {showBack && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.backText,

              {
                color: colors.headerAccent,
              },
            ]}
          >
            Back
          </Text>
        </TouchableOpacity>
      )}

      {/* ENGLISH TITLE */}

      <Text
        style={[
          styles.title,

          {
            color: colors.headerText,
          },
        ]}
      >
        {title}
      </Text>

      {/* ARABIC TITLE */}

      {arabicTitle && (
        <Text
          style={[
            styles.arabicTitle,

            {
              color: colors.headerAccent,
            },
          ]}
        >
          {arabicTitle}
        </Text>
      )}

      {/* READING APPEARANCE GEAR ICON */}

      {onSettingsPress && (
        <TouchableOpacity
          style={[
            styles.settingsButton,

            {
              backgroundColor: colors.headerButton,
            },
          ]}
          onPress={onSettingsPress}
          accessibilityLabel="Reading settings"
          accessibilityRole="button"
          activeOpacity={0.7}
        >
          <Ionicons
            name="settings-outline"
            size={22}
            color={colors.headerAccent}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}

// ==========================================
// HEADER STYLES
// ==========================================

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "space-between",

    gap: 8,

    minHeight: 40,
  },

  // ========================================
  // BACK BUTTON
  // ========================================

  backButton: {
    paddingVertical: 8,

    paddingRight: 10,
  },

  backText: {
    fontSize: 13,

    fontWeight: "600",

    color: BrandColors.lightGold,
  },

  // ========================================
  // ENGLISH TITLE
  // ========================================

  title: {
    fontSize: 20,

    fontWeight: "700",

    color: BrandColors.white,
  },

  // ========================================
  // ARABIC TITLE
  // ========================================

  arabicTitle: {
    fontSize: 17,

    fontWeight: "600",

    color: BrandColors.lightGold,
  },

  // ========================================
  // SETTINGS BUTTON
  // ========================================

  settingsButton: {
    width: 40,

    height: 40,

    borderRadius: 10,

    alignItems: "center",

    justifyContent: "center",

    backgroundColor: BrandColors.secondary,
  },
});
