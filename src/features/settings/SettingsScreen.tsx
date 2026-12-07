import Ionicons from "@expo/vector-icons/Ionicons";

import { useState } from "react";

import { Pressable, ScrollView, Text, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";

import { BrandColors as COLORS } from "../../constants/theme";

import {
  SETTINGS_MENU_ITEMS,
  type SettingsMenuItem,
} from "./settingsMenuItems";

import { styles } from "./SettingsScreen.styles";
// ==========================================
// SETTINGS SCREEN
// ==========================================

export default function SettingsScreen() {
  const [notice, setNotice] = useState("");

  // ========================================
  // CATEGORY SELECTION
  // ========================================

  const handleSelectCategory = (item: SettingsMenuItem) => {
    setNotice(`${item.title} will be available soon.`);
  };

  // ========================================
  // RESTORE DEFAULT SETTINGS
  // ========================================

  const handleRestoreDefaults = () => {
    setNotice("Restore Default Settings will be available soon.");
  };

  // ========================================
  // RENDER SETTINGS CATEGORY
  // ========================================

  const renderCategory = (item: SettingsMenuItem) => (
    <Pressable
      key={item.id}
      onPress={() => handleSelectCategory(item)}
      accessibilityRole="button"
      accessibilityLabel={item.title}
      accessibilityHint={item.description}
      style={({ pressed }) => [
        styles.categoryCard,

        pressed && styles.pressedCard,
      ]}
    >
      {/* CATEGORY ICON */}

      <View style={styles.categoryIcon}>
        <Ionicons name={item.icon} size={25} color={COLORS.primary} />
      </View>

      {/* CATEGORY INFORMATION */}

      <View style={styles.categoryContent}>
        <Text style={styles.categoryTitle}>{item.title}</Text>

        <Text style={styles.categoryUrdu}>{item.urduTitle}</Text>

        <Text style={styles.categoryDescription}>{item.description}</Text>
      </View>

      {/* NAVIGATION INDICATOR */}

      <Ionicons name="chevron-forward-outline" size={20} color={COLORS.muted} />
    </Pressable>
  );

  // ========================================
  // SCREEN UI
  // ========================================

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.container}>
        {/* SCREEN HEADER */}

        <View style={styles.header}>
          <AppHeader title="Settings" arabicTitle="ترتیبات" />
        </View>

        <View style={styles.goldDivider} />

        {/* SCROLLABLE SETTINGS CONTENT */}

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* INTRODUCTION */}

          <View style={styles.intro}>
            <Text style={styles.introTitle}>Personalize Your Experience</Text>

            <Text style={styles.introDescription}>
              Manage your application preferences and reading settings.
            </Text>
          </View>

          {/* SETTINGS CATEGORIES */}

          <View style={styles.categories}>
            {SETTINGS_MENU_ITEMS.map(renderCategory)}
          </View>

          {/* RESTORE DEFAULT SETTINGS */}

          <Pressable
            onPress={handleRestoreDefaults}
            accessibilityRole="button"
            accessibilityLabel="Restore Default Settings"
            style={({ pressed }) => [
              styles.resetButton,

              pressed && styles.pressedCard,
            ]}
          >
            <Ionicons name="refresh-outline" size={22} color={COLORS.primary} />

            <Text style={styles.resetText}>Restore Default Settings</Text>
          </Pressable>

          {/* DEVELOPMENT NOTICE */}

          {notice !== "" && (
            <View style={styles.notice}>
              <Ionicons
                name="information-circle-outline"
                size={23}
                color={COLORS.primary}
              />

              <Text style={styles.noticeText} accessibilityLiveRegion="polite">
                {notice}
              </Text>

              <Pressable
                onPress={() => setNotice("")}
                accessibilityRole="button"
                accessibilityLabel="Close message"
                hitSlop={8}
              >
                <Ionicons
                  name="close-outline"
                  size={22}
                  color={COLORS.primary}
                />
              </Pressable>
            </View>
          )}

          {/* SCREEN FOOTER */}

          <View style={styles.footer}>
            <Text style={styles.footerTitle}>Kitab o Sunnat</Text>

            <Text style={styles.footerUrdu}>کتاب و سنت</Text>

            <Text style={styles.footerNote}>Offline-first Islamic App</Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
