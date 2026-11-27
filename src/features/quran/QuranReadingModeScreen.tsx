import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";
import BottomNavigation from "../../components/BottomNavigation";
import { BrandColors as COLORS } from "../../constants/theme";
import { styles } from "./QuranReadingModeScreen.styles";

const mushafFormats = [13, 15, 16] as const;

export default function QuranReadingModeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* FIXED HEADER */}
        <View style={styles.header}>
          <AppHeader
            title="Al Quran"
            arabicTitle="القرآن الكريم"
            onBack={() => router.replace("/")}
          />

          <Text style={styles.bismillah}>
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </Text>
        </View>

        {/* SCROLLABLE CONTENT */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Choose Reading Mode</Text>

          <Text style={styles.description}>
            Read, understand and connect with the Quran.
          </Text>

          {/* QURAN WITH TRANSLATION */}
          <TouchableOpacity
            style={styles.translationCard}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Quran with Translation"
            onPress={() => router.push("/quran")}
          >
            <View style={styles.cardTop}>
              <View style={styles.iconBox}>
                <MaterialCommunityIcons
                  name="book-open-variant"
                  size={32}
                  color={COLORS.lightGold}
                />
              </View>

              <Text style={styles.urduTitle}>قرآن مجید مع ترجمہ</Text>
            </View>

            <Text style={styles.cardTitle}>Quran with Translation</Text>

            <Text style={styles.cardDescription}>
              Read the Holy Quran with understanding.
            </Text>

            <View style={styles.divider} />

            <View style={styles.cardFooter}>
              <Text style={styles.footerText}>Surah · Parah · Bookmarks</Text>

              <MaterialCommunityIcons
                name="arrow-right"
                size={24}
                color={COLORS.lightGold}
              />
            </View>
          </TouchableOpacity>

          {/* QURAN WITHOUT TRANSLATION */}
          <TouchableOpacity
            style={styles.mushafCard}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Quran without Translation"
            onPress={() => router.push("/mushaf")}
          >
            <View style={styles.cardTop}>
              <View style={[styles.iconBox, styles.mushafIconBox]}>
                <MaterialCommunityIcons
                  name="book-open-page-variant-outline"
                  size={32}
                  color={COLORS.primary}
                />
              </View>

              <Text style={[styles.urduTitle, styles.mushafUrduTitle]}>
                قرآن مجید بلا ترجمہ
              </Text>
            </View>

            <Text style={[styles.cardTitle, styles.mushafTitle]}>
              Quran without Translation
            </Text>

            <Text style={[styles.cardDescription, styles.mushafDescription]}>
              Traditional Mushaf for recitation.
            </Text>

            <View style={styles.formatsRow}>
              {mushafFormats.map((lines) => (
                <View key={lines} style={styles.formatBox}>
                  <Text style={styles.formatNumber}>{lines}</Text>

                  <Text style={styles.formatLabel}>Lines</Text>
                </View>
              ))}
            </View>

            <View style={[styles.divider, styles.mushafDivider]} />

            <View style={styles.cardFooter}>
              <Text style={[styles.footerText, styles.mushafFooterText]}>
                Select Mushaf Format
              </Text>

              <MaterialCommunityIcons
                name="arrow-right"
                size={24}
                color={COLORS.primary}
              />
            </View>
          </TouchableOpacity>
        </ScrollView>

        {/* FIXED BOTTOM NAVIGATION */}
        <BottomNavigation
          items={[
            {
              id: "Home",
              label: "Home",
              icon: "home-outline",
            },
            {
              id: "Quran",
              label: "Quran",
              icon: "book-open-variant",
            },
          ]}
          activeItem="Quran"
          onSelect={(id) => {
            if (id === "Home") {
              router.replace("/");
            }
          }}
        />
      </View>
    </SafeAreaView>
  );
}
