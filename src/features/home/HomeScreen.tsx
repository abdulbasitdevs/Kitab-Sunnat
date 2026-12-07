import HomeMenuDrawer from "./components/HomeMenuDrawer";

import PrayerTimesModal from "../prayer/components/PrayerTimesModal";
import type { HomeMenuItem } from "./homeMenuItems";

import type { PrayerName } from "../prayer/prayerTypes";
import { usePrayerTimes } from "../prayer/usePrayerTimes";

import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import {
  formatPrayerTime,
  getCurrentPrayer,
  getPrayerDateKey,
} from "../prayer/prayerCalculator";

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

  const [menuDrawerVisible, setMenuDrawerVisible] = useState(false);

  const [prayerModalVisible, setPrayerModalVisible] = useState(false);

  const [selectedPrayer, setSelectedPrayer] = useState<PrayerName | null>(null);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const {
    location,
    dateKey: prayerDateKey,
    preferences: prayerPreferences,
    today: dailyPrayerTimes,
    upcomingPrayer,
    isDaytime,
    error: prayerError,
  } = usePrayerTimes(currentTime);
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

      setCurrentTime(new Date());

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
  // ========================================
  // PRAYER MODAL CONTROLS
  // ========================================
  // ========================================
  // HOME MENU DRAWER CONTROLS
  // ========================================

  const openMenuDrawer = () => {
    setComingSoon("");
    setMenuDrawerVisible(true);
  };

  const closeMenuDrawer = () => {
    setMenuDrawerVisible(false);
  };

  const handleMenuSelection = (item: HomeMenuItem) => {
    if (item.id === "settings") {
      setComingSoon("");

      router.push("/settings");

      return;
    }

    if (item.id === "about-app") {
      setComingSoon("");

      router.push("/about");

      return;
    }

    setComingSoon(item.title);
  };
  const openPrayerModal = (prayer?: PrayerName) => {
    setComingSoon("");
    setSelectedPrayer(prayer ?? null);
    setPrayerModalVisible(true);
  };

  const closePrayerModal = () => {
    setPrayerModalVisible(false);
    setSelectedPrayer(null);
  };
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

  const today = currentTime.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: location.timeZone,
  });

  const localTime = formatPrayerTime(currentTime, location.timeZone);

  const upcomingPrayerTime = upcomingPrayer
    ? formatPrayerTime(upcomingPrayer.time, location.timeZone)
    : "--:--";

  const isTomorrowPrayer = upcomingPrayer
    ? getPrayerDateKey(upcomingPrayer.time, location.timeZone) !== prayerDateKey
    : false;
  const currentPrayer = dailyPrayerTimes
    ? getCurrentPrayer(currentTime, dailyPrayerTimes)
    : null;

  const currentPrayerName =
    currentPrayer?.name ?? (dailyPrayerTimes ? "Isha" : null);
  const prayerTimes = (
    ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const
  ).map((name) => {
    const prayer = dailyPrayerTimes?.prayers.find((item) => item.name === name);

    return {
      name,
      time: prayer ? formatPrayerTime(prayer.time, location.timeZone) : "--:--",
    };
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
              <TouchableOpacity
                accessibilityLabel="Open menu"
                accessibilityRole="button"
                onPress={openMenuDrawer}
                style={styles.headerButton}
                activeOpacity={0.75}
              >
                <MaterialCommunityIcons
                  name="menu"
                  size={28}
                  color={COLORS.white}
                />
              </TouchableOpacity>

              <View style={styles.headerCenter}>
                <Text style={styles.urduName}>کتاب و سنت</Text>
              </View>

              <View style={styles.headerRight}>
                <Text style={styles.homeLabel}>Home</Text>
              </View>
            </View>

            {/* LOCATION AND LOCAL TIME */}

            <View style={styles.locationTimeRow}>
              <TouchableOpacity
                style={styles.locationSection}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Select location"
                onPress={() => openFeature("Location")}
              >
                <MaterialCommunityIcons
                  name="map-marker-outline"
                  size={25}
                  color={COLORS.lightGold}
                />

                <View style={styles.locationDetails}>
                  <Text style={styles.locationName}>
                    {location.city}, {location.country}
                  </Text>

                  <Text style={styles.locationDate}>{today}</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.localTimeSection}>
                <MaterialCommunityIcons
                  name={
                    isDaytime === null
                      ? "clock-outline"
                      : isDaytime
                        ? "weather-sunny"
                        : "weather-night"
                  }
                  size={32}
                  color={COLORS.lightGold}
                />

                <View>
                  <Text style={styles.localTime}>{localTime}</Text>

                  <Text style={styles.dayNightLabel}>
                    {isDaytime === null
                      ? "Unavailable"
                      : isDaytime
                        ? "Daytime"
                        : "Nighttime"}
                  </Text>
                </View>
              </View>
            </View>

            {/* NEXT PRAYER */}

            <TouchableOpacity
              style={styles.nextPrayerCard}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="View prayer times"
              onPress={() => openPrayerModal()}
            >
              <View style={styles.prayerInfo}>
                <Text style={styles.prayerLabel}>Upcoming Prayer</Text>

                <Text style={styles.nextPrayerTime}>
                  {upcomingPrayer?.name ?? "Unavailable"}
                </Text>

                <Text style={styles.dateText}>
                  {prayerError
                    ? prayerError
                    : `${upcomingPrayerTime}${isTomorrowPrayer ? " · Tomorrow" : ""}`}
                </Text>
              </View>

              <MaterialCommunityIcons
                name={
                  upcomingPrayer?.name === "Fajr"
                    ? "weather-sunset-up"
                    : upcomingPrayer?.name === "Maghrib"
                      ? "weather-sunset-down"
                      : upcomingPrayer?.name === "Isha"
                        ? "weather-night"
                        : upcomingPrayer
                          ? "weather-sunny"
                          : "clock-outline"
                }
                size={48}
                color={COLORS.lightGold}
              />

              <MaterialCommunityIcons
                name="chevron-down"
                size={24}
                color={COLORS.lightGold}
              />
            </TouchableOpacity>
          </View>

          {/* MAIN CONTENT */}

          <View style={styles.content}>
            {/* DAILY PRAYER TIMES */}

            <View style={styles.prayerRow}>
              {prayerTimes.map((prayer) => {
                const isCurrent = currentPrayerName === prayer.name;

                return (
                  <TouchableOpacity
                    key={prayer.name}
                    style={[
                      styles.prayerCard,
                      isCurrent && styles.activePrayerCard,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${prayer.name}, ${prayer.time}`}
                    onPress={() => openPrayerModal(prayer.name)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.prayerName,
                        isCurrent && styles.activePrayerText,
                      ]}
                    >
                      {prayer.name}
                    </Text>

                    <Text
                      style={[
                        styles.prayerTime,
                        isCurrent && styles.activePrayerText,
                      ]}
                    >
                      {prayer.time}
                    </Text>
                  </TouchableOpacity>
                );
              })}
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
        {/* HOME MENU DRAWER */}

        <HomeMenuDrawer
          visible={menuDrawerVisible}
          onClose={closeMenuDrawer}
          onSelect={handleMenuSelection}
        />
        {/* PRAYER TIMES MODAL */}

        <PrayerTimesModal
          visible={prayerModalVisible}
          onClose={closePrayerModal}
          location={location}
          schedule={dailyPrayerTimes}
          upcomingPrayer={upcomingPrayer}
          preferences={prayerPreferences}
          selectedPrayer={selectedPrayer}
          onSelectPrayer={setSelectedPrayer}
        />
      </View>
    </SafeAreaView>
  );
}
