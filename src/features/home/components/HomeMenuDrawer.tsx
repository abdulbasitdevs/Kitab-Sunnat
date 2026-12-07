import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";
import { DEVELOPER_INFORMATION } from "../../about/aboutContent";

import { useEffect, useRef, useState } from "react";

import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import AppBrandLogo from "../../../components/branding/AppBrandLogo";

import { BrandColors as COLORS } from "../../../constants/theme";

import { HOME_MENU_SECTIONS, type HomeMenuItem } from "../homeMenuItems";

import { styles } from "./HomeMenuDrawer.styles";

// ==========================================
// HOME MENU DRAWER PROPS
// ==========================================

type HomeMenuDrawerProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (item: HomeMenuItem) => void;
};

// ==========================================
// HOME MENU DRAWER
// ==========================================

export default function HomeMenuDrawer({
  visible,
  onClose,
  onSelect,
}: HomeMenuDrawerProps) {
  const appVersion = Constants.expoConfig?.version ?? "Unknown";

  // ========================================
  // DRAWER ANIMATION STATE
  // ========================================

  const [isMounted, setIsMounted] = useState(visible);

  const pendingSelection = useRef<HomeMenuItem | null>(null);

  const [animationProgress] = useState(() => new Animated.Value(0));

  // ========================================
  // OPEN AND CLOSE ANIMATION
  // ========================================

  useEffect(() => {
    if (!visible && !isMounted) {
      return;
    }

    const animation = Animated.timing(animationProgress, {
      toValue: visible ? 1 : 0,

      duration: visible ? 260 : 220,

      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),

      useNativeDriver: Platform.OS !== "web",
    });

    animation.start(({ finished }) => {
      if (finished) {
        setIsMounted(visible);
      }
    });

    return () => {
      animation.stop();
    };
  }, [visible, isMounted, animationProgress]);
  // ========================================
  // EXECUTE SELECTION AFTER DRAWER CLOSES
  // ========================================

  useEffect(() => {
    if (visible || isMounted) return;

    const selectedItem = pendingSelection.current;

    if (!selectedItem) return;

    pendingSelection.current = null;

    onSelect(selectedItem);
  }, [visible, isMounted, onSelect]);
  // ========================================
  // ANIMATED VALUES
  // ========================================

  const drawerTranslateX = animationProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-340, 0],
  });

  const backdropOpacity = animationProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.45],
  });

  // ========================================
  // MENU ITEM SELECTION
  // ========================================

  const handleSelect = (item: HomeMenuItem) => {
    if (!visible || pendingSelection.current) return;

    pendingSelection.current = item;

    onClose();
  };

  // ========================================
  // DRAWER UI
  // ========================================

  return (
    <Modal
      visible={visible || isMounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* ================================== */}
        {/* ANIMATED BACKGROUND OVERLAY */}
        {/* ================================== */}

        <Animated.View
          pointerEvents="none"
          style={[
            styles.animatedBackdrop,

            {
              opacity: backdropOpacity,
            },
          ]}
        />

        <View style={styles.overlayContent}>
          {/* BACKGROUND PRESSABLE */}

          <Pressable
            style={styles.backdrop}
            onPress={onClose}
            accessible={false}
          />

          {/* ================================== */}
          {/* ANIMATED DRAWER CONTAINER */}
          {/* ================================== */}

          <Animated.View
            style={[
              styles.drawer,

              {
                transform: [
                  {
                    translateX: drawerTranslateX,
                  },
                ],
              },
            ]}
            accessibilityViewIsModal
            pointerEvents={visible ? "auto" : "none"}
          >
            <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
              {/* ================================== */}
              {/* BRAND HEADER */}
              {/* ================================== */}

              <View style={styles.header}>
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close menu"
                  hitSlop={8}
                  style={styles.closeButton}
                >
                  <Ionicons
                    name="close-outline"
                    size={25}
                    color={COLORS.lightGold}
                  />
                </Pressable>

                <AppBrandLogo width={112} />

                <Text style={styles.appName}>Kitab o Sunnat</Text>

                <Text style={styles.appNameUrdu}>کتاب و سنت</Text>

                <Text style={styles.tagline}>
                  Quran, Sunnah aur Hidayat aik hi jagah
                </Text>
              </View>

              <View style={styles.goldDivider} />

              {/* ================================== */}
              {/* SCROLLABLE MENU */}
              {/* ================================== */}

              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {HOME_MENU_SECTIONS.map((section, sectionIndex) => (
                  <View key={section.id} style={styles.section}>
                    {sectionIndex > 0 && <View style={styles.sectionDivider} />}

                    <Text style={styles.sectionTitle}>{section.title}</Text>

                    {section.items.map((item) => (
                      <Pressable
                        key={item.id}
                        onPress={() => handleSelect(item)}
                        accessibilityRole="button"
                        accessibilityLabel={item.title}
                        style={({ pressed }) => [
                          styles.menuRow,

                          pressed && styles.pressedRow,
                        ]}
                      >
                        {/* MENU ICON */}

                        <View style={styles.menuIcon}>
                          <Ionicons
                            name={item.icon}
                            size={22}
                            color={COLORS.primary}
                          />
                        </View>

                        {/* ENGLISH LABEL */}

                        <Text style={styles.menuTitle}>{item.title}</Text>

                        {/* URDU LABEL */}

                        <Text style={styles.menuTitleUrdu}>
                          {item.urduTitle}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ))}
              </ScrollView>

              {/* ================================== */}
              {/* DRAWER FOOTER */}
              {/* ================================== */}

              <View style={styles.footer}>
                <Text style={styles.footerAppName}>Kitab o Sunnat</Text>

                <Text style={styles.versionText}>Version {appVersion}</Text>

                {/* DEVELOPER CREDIT */}

                <View style={styles.developerCreditContainer}>
                  <Text style={styles.developerCreditLabel}>
                    {DEVELOPER_INFORMATION.credit}
                  </Text>

                  <Text style={styles.developerCreditName}>
                    {DEVELOPER_INFORMATION.name}
                  </Text>
                </View>

                <View style={styles.offlineRow}>
                  <Ionicons
                    name="cloud-offline-outline"
                    size={15}
                    color={COLORS.secondary}
                  />

                  <Text style={styles.offlineText}>
                    Offline-first Islamic App
                  </Text>
                </View>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}
