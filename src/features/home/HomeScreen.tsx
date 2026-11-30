import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNavigation, {
  type NavigationItem,
} from "../../components/BottomNavigation";
import { BrandColors as COLORS } from "../../constants/theme";
import { styles } from "./HomeScreen.styles";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const prayerTimes = [
  { name: "Fajr", time: "--:--" },
  { name: "Dhuhr", time: "--:--" },
  { name: "Asr", time: "--:--" },
  { name: "Maghrib", time: "--:--" },
  { name: "Isha", time: "--:--" },
];

const essentials: {
  title: string;
  icon: IconName;
}[] = [
  { title: "Duas", icon: "hands-pray" },
  { title: "Qibla", icon: "compass-outline" },
  { title: "Tasbeeh", icon: "counter" },
  { title: "99 Names", icon: "star-four-points-outline" },
  { title: "Calendar", icon: "calendar-month-outline" },
  { title: "Salah Guide", icon: "mosque" },
];

const tabs: NavigationItem[] = [
  { id: "Home", label: "Home", icon: "home" },
  { id: "Quran", label: "Quran", icon: "book-open-variant" },
  { id: "Hadith", label: "Hadith", icon: "bookshelf" },
  { id: "Saved", label: "Saved", icon: "bookmark-outline" },
  { id: "More", label: "More", icon: "dots-horizontal" },
];

export default function HomeScreen() {
  const router = useRouter();
  const [comingSoon, setComingSoon] = React.useState("");

  const openFeature = (feature: string) => {
    if (feature === "Home") return;

    if (
      feature === "Al Quran" ||
      feature === "Quran" ||
      feature === "Continue Reading"
    ) {
      router.push("/quran-reading-mode");
      return;
    }

    setComingSoon(feature);
  };

  const today = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.container}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* HEADER */}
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

            {/* EXPLORE SECTION */}
            <Text style={styles.sectionTitle}>Explore Islamic Knowledge</Text>

            <View style={styles.mainCardsRow}>
              {/* HADITH */}
              <TouchableOpacity
                style={[styles.mainCard, { backgroundColor: COLORS.secondary }]}
                activeOpacity={0.85}
                onPress={() => openFeature("Hadith")}
              >
                <MaterialCommunityIcons
                  name="book-open-variant"
                  size={42}
                  color={COLORS.lightGold}
                />

                <Text style={styles.mainCardTitle}>Hadith</Text>

                <Text style={styles.mainCardArabic}>الحديث النبوي</Text>

                <Text style={styles.mainCardSubtitle}>Learn the Sunnah</Text>
              </TouchableOpacity>

              {/* QURAN */}
              <TouchableOpacity
                style={[styles.mainCard, { backgroundColor: COLORS.primary }]}
                activeOpacity={0.85}
                onPress={() => openFeature("Al Quran")}
              >
                <MaterialCommunityIcons
                  name="book-open-page-variant-outline"
                  size={42}
                  color={COLORS.lightGold}
                />

                <Text style={styles.mainCardTitle}>Al Quran</Text>

                <Text style={styles.mainCardArabic}>القرآن الكريم</Text>

                <Text style={styles.mainCardSubtitle}>Read & understand</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.mainCardsRow, { marginTop: 12 }]}>
              <TouchableOpacity
                style={[styles.mainCard, { backgroundColor: COLORS.primary }]}
                activeOpacity={0.85}
                onPress={() => openFeature("Fiqh")}
              >
                <MaterialCommunityIcons
                  name="scale-balance"
                  size={42}
                  color={COLORS.lightGold}
                />

                <Text style={[styles.mainCardTitle, { textAlign: "center" }]}>
                  Fiqh
                </Text>

                <Text style={[styles.mainCardArabic, { textAlign: "center" }]}>
                  الفقه
                </Text>

                <Text style={styles.mainCardSubtitle}>
                  Explore Islamic rulings
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.mainCard, { backgroundColor: COLORS.secondary }]}
                activeOpacity={0.85}
                onPress={() => openFeature("Dua & Azkar")}
              >
                <MaterialCommunityIcons
                  name="hands-pray"
                  size={42}
                  color={COLORS.lightGold}
                />

                <Text style={[styles.mainCardTitle, { textAlign: "center" }]}>
                  Dua & Azkar
                </Text>

                <Text style={[styles.mainCardArabic, { textAlign: "center" }]}>
                  دعا و اذکار
                </Text>

                <Text style={styles.mainCardSubtitle}>Daily supplications</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.mainCardsRow, { marginTop: 12 }]}>
              <TouchableOpacity
                style={[styles.mainCard, { backgroundColor: COLORS.secondary }]}
                activeOpacity={0.85}
                onPress={() => openFeature("Islamic Tools")}
              >
                <MaterialCommunityIcons
                  name="tools"
                  size={42}
                  color={COLORS.lightGold}
                />

                <Text style={[styles.mainCardTitle, { textAlign: "center" }]}>
                  Islamic Tools
                </Text>

                <Text style={[styles.mainCardArabic, { textAlign: "center" }]}>
                  اسلامی سہولیات
                </Text>

                <Text style={styles.mainCardSubtitle}>
                  Useful Islamic tools
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.mainCard, { backgroundColor: COLORS.primary }]}
                activeOpacity={0.85}
                onPress={() => openFeature("Bookmarks")}
              >
                <MaterialCommunityIcons
                  name="bookmark-outline"
                  size={42}
                  color={COLORS.lightGold}
                />

                <Text style={[styles.mainCardTitle, { textAlign: "center" }]}>
                  Bookmarks
                </Text>

                <Text style={[styles.mainCardArabic, { textAlign: "center" }]}>
                  محفوظات
                </Text>

                <Text style={styles.mainCardSubtitle}>Saved content</Text>
              </TouchableOpacity>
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

            {/* DAILY ESSENTIALS */}
            <Text style={styles.sectionTitle}>Daily Essentials</Text>

            <View style={styles.essentialsGrid}>
              {essentials.map((item) => (
                <TouchableOpacity
                  key={item.title}
                  style={styles.essentialCard}
                  activeOpacity={0.75}
                  onPress={() => openFeature(item.title)}
                >
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={29}
                    color={COLORS.primary}
                  />

                  <Text style={styles.essentialTitle}>{item.title}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* AYAH OF THE DAY */}
            <TouchableOpacity
              style={styles.ayahCard}
              activeOpacity={0.85}
              onPress={() => openFeature("Ayah of the Day")}
            >
              <View style={styles.ayahHeader}>
                <Text style={styles.ayahHeading}>Ayah of the Day</Text>

                <MaterialCommunityIcons
                  name="bookmark-outline"
                  size={21}
                  color="#927435"
                />
              </View>

              <Text style={styles.ayahArabic}>
                فَإِنَّ مَعَ الْعُسْرِ يُسْرًا
              </Text>

              <Text style={styles.ayahTranslation}>
                Indeed, with hardship comes ease.
              </Text>

              <Text style={styles.ayahReference}>Surah Ash-Sharh · 94:5</Text>
            </TouchableOpacity>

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

        {/* BOTTOM NAVIGATION */}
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
