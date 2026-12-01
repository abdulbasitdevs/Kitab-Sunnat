import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";

import React, { useEffect, useState } from "react";

import {
  ActivityIndicator,
  AppState,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import BottomNavigation, {
  type NavigationItem,
} from "../../components/BottomNavigation";

import { BrandColors as COLORS } from "../../constants/theme";

import {
  getDailyGuidance,
  getLocalDateKey,
  type DailyGuidance,
} from "./dailyGuidance";

import { styles } from "./HomeScreen.styles";

// ==========================================
// TYPES
// ==========================================

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

type HomeFeature = {
  id: string;
  title: string;
  urduTitle: string;
  subtitle: string;
  icon: IconName;
  backgroundColor: string;
};

// ==========================================
// PRAYER TIMES
// ==========================================

// Actual prayer calculation will be
// implemented in the Islamic Tools module.

const prayerTimes = [
  { name: "Fajr", time: "--:--" },
  { name: "Dhuhr", time: "--:--" },
  { name: "Asr", time: "--:--" },
  { name: "Maghrib", time: "--:--" },
  { name: "Isha", time: "--:--" },
];

// ==========================================
// MAIN HOME FEATURES
// ==========================================

const homeFeatures: readonly HomeFeature[] = [
  {
    id: "Quran",
    title: "Quran",
    urduTitle: "قرآن مجید",
    subtitle: "Read & understand",
    icon: "book-open-page-variant-outline",
    backgroundColor: COLORS.primary,
  },

  {
    id: "Hadith",
    title: "Hadith",
    urduTitle: "حدیث نبوی",
    subtitle: "Learn the Sunnah",
    icon: "book-open-variant",
    backgroundColor: COLORS.secondary,
  },

  {
    id: "Fiqh",
    title: "Fiqh",
    urduTitle: "فقہ",
    subtitle: "Islamic rulings",
    icon: "scale-balance",
    backgroundColor: COLORS.secondary,
  },

  {
    id: "Islamic Tools",
    title: "Islamic Tools",
    urduTitle: "اسلامی سہولیات",
    subtitle: "Essential Islamic tools",
    icon: "compass-outline",
    backgroundColor: COLORS.primary,
  },

  {
    id: "Dua & Azkar",
    title: "Dua & Azkar",
    urduTitle: "دعا و اذکار",
    subtitle: "Daily supplications",
    icon: "hands-pray",
    backgroundColor: COLORS.primary,
  },

  {
    id: "Deen o Hikmat",
    title: "Deen o Hikmat",
    urduTitle: "دین و حکمت",
    subtitle: "Knowledge & wisdom",
    icon: "lightbulb-outline",
    backgroundColor: COLORS.secondary,
  },
];

// ==========================================
// BOTTOM NAVIGATION
// ==========================================

const tabs: NavigationItem[] = [
  {
    id: "Home",
    label: "Home",
    icon: "home",
  },
  {
    id: "Quran",
    label: "Quran",
    icon: "book-open-variant",
  },
  {
    id: "Hadith",
    label: "Hadith",
    icon: "bookshelf",
  },
  {
    id: "Saved",
    label: "Saved",
    icon: "bookmark-outline",
  },
  {
    id: "More",
    label: "More",
    icon: "dots-horizontal",
  },
];

// ==========================================
// HOME SCREEN
// ==========================================

export default function HomeScreen() {
  const router = useRouter();

  const [comingSoon, setComingSoon] = useState("");

  // ========================================
  // DAILY GUIDANCE STATE
  // ========================================

  const [dateKey, setDateKey] = useState(() => getLocalDateKey());

  const [dailyGuidance, setDailyGuidance] = useState<DailyGuidance | null>(
    null,
  );

  const [guidanceLoading, setGuidanceLoading] = useState(true);

  const [guidanceError, setGuidanceError] = useState("");

  const [guidanceRetry, setGuidanceRetry] = useState(0);

  // ========================================
  // CHECK LOCAL DATE CHANGES
  // ========================================

  useEffect(() => {
    const refreshDate = () => {
      const currentDate = getLocalDateKey();

      setDateKey((previous) =>
        previous === currentDate ? previous : currentDate,
      );
    };

    // Detect a new day while the app
    // remains open.

    const interval = setInterval(refreshDate, 30_000);

    // Refresh when returning to the app.

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshDate();
      }
    });

    refreshDate();

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  // ========================================
  // LOAD DAILY GUIDANCE
  // ========================================

  useEffect(() => {
    let isActive = true;

    async function loadGuidance() {
      setGuidanceLoading(true);
      setGuidanceError("");
      setDailyGuidance(null);

      try {
        const [year, month, day] = dateKey.split("-").map(Number);

        const selectedDate = new Date(year, month - 1, day, 12);

        const guidance = await getDailyGuidance(selectedDate);

        if (!isActive) return;

        if (guidance.dateKey !== dateKey) {
          throw new Error("Daily Guidance date mismatch.");
        }

        setDailyGuidance(guidance);
      } catch {
        if (!isActive) return;

        setGuidanceError("Daily Guidance could not be loaded.");
      } finally {
        if (isActive) {
          setGuidanceLoading(false);
        }
      }
    }

    void loadGuidance();

    return () => {
      isActive = false;
    };
  }, [dateKey, guidanceRetry]);

  // Never show a previous day's Ayah.

  const currentGuidance =
    dailyGuidance?.dateKey === dateKey ? dailyGuidance : null;

  // ========================================
  // FEATURE NAVIGATION
  // ========================================

  const openFeature = (feature: string) => {
    if (feature === "Home") return;

    if (
      feature === "Al Quran" ||
      feature === "Quran" ||
      feature === "Continue Reading"
    ) {
      setComingSoon("");

      router.push("/quran-reading-mode");

      return;
    }

    setComingSoon(feature);
  };

  // ========================================
  // DAILY GUIDANCE NAVIGATION
  // ========================================

  const openDailyGuidance = () => {
    if (!currentGuidance) return;

    router.push({
      pathname: "/quran-reader",
      params: {
        surahId: String(currentGuidance.surahId),
      },
    });
  };

  // ========================================
  // DISPLAY CURRENT DATE
  // ========================================

  const today = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // ========================================
  // RENDER MAIN FEATURE
  // ========================================

  const renderFeature = (feature: HomeFeature) => (
    <TouchableOpacity
      key={feature.id}
      style={[
        styles.mainCard,
        {
          backgroundColor: feature.backgroundColor,
        },
      ]}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={feature.title}
      onPress={() => openFeature(feature.id)}
    >
      <MaterialCommunityIcons
        name={feature.icon}
        size={42}
        color={COLORS.lightGold}
      />

      <Text style={styles.mainCardTitle}>{feature.title}</Text>

      <Text style={styles.mainCardArabic}>{feature.urduTitle}</Text>

      <Text style={styles.mainCardSubtitle}>{feature.subtitle}</Text>
    </TouchableOpacity>
  );

  // ========================================
  // SCREEN CONTENT
  // ========================================

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* EXISTING HEADER */}

          <View style={styles.header}>
            <View style={styles.headerTop}>
              <View>
                <Text style={styles.appName}>Kitab o Sunnat</Text>

                <Text style={styles.urduName}>کتاب و سنت</Text>
              </View>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  accessibilityLabel="Search"
                  onPress={() => openFeature("Search")}
                  style={styles.headerButton}
                >
                  <MaterialCommunityIcons
                    name="magnify"
                    size={25}
                    color={COLORS.white}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityLabel="Menu"
                  onPress={() => openFeature("Menu")}
                  style={styles.headerButton}
                >
                  <MaterialCommunityIcons
                    name="menu"
                    size={27}
                    color={COLORS.white}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* GREETING */}

            <Text style={styles.greeting}>السلام عليكم ورحمة الله وبركاته</Text>

            {/* NEXT PRAYER */}

            <TouchableOpacity
              style={styles.nextPrayerCard}
              activeOpacity={0.85}
              onPress={() => openFeature("Prayer Times")}
            >
              <View style={styles.prayerInfo}>
                <Text style={styles.prayerLabel}>Next Prayer</Text>

                <Text style={styles.nextPrayerTime}>Set Location</Text>

                <Text style={styles.dateText}>{today}</Text>
              </View>

              <MaterialCommunityIcons
                name="moon-waning-crescent"
                size={58}
                color={COLORS.lightGold}
              />
            </TouchableOpacity>
          </View>

          {/* MAIN CONTENT */}

          <View style={styles.content}>
            {/* DAILY PRAYER TIMES */}

            <View style={styles.prayerRow}>
              {prayerTimes.map((prayer) => (
                <TouchableOpacity
                  key={prayer.name}
                  style={styles.prayerCard}
                  onPress={() => openFeature("Prayer Times")}
                  activeOpacity={0.75}
                >
                  <Text style={styles.prayerName}>{prayer.name}</Text>

                  <Text style={styles.prayerTime}>{prayer.time}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* MAIN CATEGORIES */}

            <Text style={styles.sectionTitle}>Explore Islamic Knowledge</Text>

            <View style={styles.mainCardsRow}>
              {homeFeatures.slice(0, 2).map(renderFeature)}
            </View>

            <View style={[styles.mainCardsRow, styles.mainCardsRowSpacing]}>
              {homeFeatures.slice(2, 4).map(renderFeature)}
            </View>

            <View style={[styles.mainCardsRow, styles.mainCardsRowSpacing]}>
              {homeFeatures.slice(4, 6).map(renderFeature)}
            </View>

            {/* CONTINUE READING */}

            <TouchableOpacity
              style={styles.continueCard}
              activeOpacity={0.8}
              onPress={() => openFeature("Continue Reading")}
            >
              <View style={styles.continueIcon}>
                <MaterialCommunityIcons
                  name="book-open-page-variant-outline"
                  size={25}
                  color={COLORS.primary}
                />
              </View>

              <View style={styles.continueText}>
                <Text style={styles.continueTitle}>Continue Reading</Text>

                <Text style={styles.continueSubtitle}>
                  Start reading the Holy Quran
                </Text>
              </View>

              <MaterialCommunityIcons
                name="chevron-right"
                size={25}
                color={COLORS.primary}
              />
            </TouchableOpacity>

            {/* DAILY GUIDANCE */}

            <View style={styles.ayahCard}>
              <View style={styles.ayahHeader}>
                <Text style={styles.ayahHeading}>Daily Guidance</Text>

                <Text style={styles.ayahHeadingUrdu}>آج کی نصیحت</Text>
              </View>

              {guidanceLoading ? (
                <View style={styles.guidanceStatus}>
                  <ActivityIndicator size="small" color={COLORS.primary} />

                  <Text style={styles.guidanceStatusText}>
                    Loading Daily Guidance...
                  </Text>
                </View>
              ) : guidanceError ? (
                <View style={styles.guidanceStatus}>
                  <Text style={styles.guidanceStatusText}>{guidanceError}</Text>

                  <TouchableOpacity
                    style={styles.guidanceRetryButton}
                    accessibilityRole="button"
                    onPress={() => setGuidanceRetry((previous) => previous + 1)}
                  >
                    <Text style={styles.guidanceRetryText}>Try Again</Text>
                  </TouchableOpacity>
                </View>
              ) : currentGuidance ? (
                <>
                  {/* ORIGINAL ARABIC */}

                  <Text style={styles.ayahArabic} selectable>
                    {currentGuidance.arabicText}
                  </Text>

                  {/* ORIGINAL URDU TRANSLATION */}

                  <Text style={styles.ayahTranslation} selectable>
                    {currentGuidance.translation}
                  </Text>

                  {/* SURAH AND AYAH REFERENCE */}

                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Read the complete Surah"
                    onPress={openDailyGuidance}
                    activeOpacity={0.75}
                    style={styles.ayahFooter}
                  >
                    <Text style={styles.ayahReference}>
                      {currentGuidance.surahName}
                      {" · "}
                      {currentGuidance.surahId}
                      {":"}
                      {currentGuidance.ayahNumber}
                    </Text>

                    <MaterialCommunityIcons
                      name="book-open-variant"
                      size={22}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>
                </>
              ) : null}
            </View>

            {/* DEVELOPMENT NOTICE */}

            {comingSoon !== "" && (
              <View style={styles.notice}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.noticeTitle}>{comingSoon}</Text>

                  <Text style={styles.noticeText}>
                    This feature will be available soon.
                  </Text>
                </View>

                <TouchableOpacity
                  accessibilityLabel="Close message"
                  onPress={() => setComingSoon("")}
                >
                  <MaterialCommunityIcons
                    name="close"
                    size={23}
                    color={COLORS.primary}
                  />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>

        {/* EXISTING BOTTOM NAVIGATION */}

        <BottomNavigation
          items={tabs}
          activeItem="Home"
          onSelect={openFeature}
          variant="home"
        />
      </View>
    </SafeAreaView>
  );
}
