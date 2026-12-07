import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";
import BottomNavigation from "../../components/BottomNavigation";
import { BrandColors as COLORS } from "../../constants/theme";

import { MUSHAF_SOURCES } from "../mushaf/mushafSources";
import { isMushafStorageAvailable } from "../mushaf/mushafStorage";

import { styles } from "./QuranReadingModeScreen.styles";

const mushafFormats = Object.values(MUSHAF_SOURCES);

export default function QuranReadingModeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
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

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Choose Reading Mode</Text>

          <Text style={styles.description}>
            Read, understand and connect with the Quran.
          </Text>

          {/* Quran with Translation */}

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

          {/* Quran without Translation */}

          <View style={styles.mushafCard}>
            <View style={styles.mushafHeader}>
              <Text style={styles.mushafUrduTitle}>قرآن مجید بلا ترجمہ</Text>

              <Text style={styles.mushafTitle}>Quran without Translation</Text>

              <Text style={styles.mushafDescription}>
                Read the Uthmani Quran or traditional Indo-Pak Mushaf
              </Text>
            </View>

            <TouchableOpacity
              style={styles.mushafRow}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Arabic Quran Uthmani"
              onPress={() => router.push("/uthmani")}
            >
              <View style={styles.bookCover}>
                <View style={styles.bookBorder}>
                  <View style={styles.bookDiamond}>
                    <Text style={styles.bookNumber}>16</Text>
                  </View>
                </View>

                <View style={styles.bookSpine} />
              </View>

              <View style={styles.mushafRowContent}>
                <Text style={styles.mushafRowTitle}>
                  Arabic Quran — Uthmani
                </Text>

                <Text style={styles.mushafRowDescription}>
                  Uthmani Script · 16-Line Layout
                </Text>
              </View>

              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={COLORS.primary}
              />
            </TouchableOpacity>

            <View style={styles.mushafDivider} />

            {mushafFormats.map((format, index) => {
              const available = isMushafStorageAvailable(format.id);

              return (
                <View key={format.id}>
                  {index > 0 && <View style={styles.mushafDivider} />}

                  <TouchableOpacity
                    activeOpacity={0.7}
                    disabled={!available}
                    accessibilityRole="button"
                    accessibilityLabel={format.title}
                    accessibilityState={{
                      disabled: !available,
                    }}
                    style={[styles.mushafRow, !available && styles.disabledRow]}
                    onPress={() =>
                      router.push({
                        pathname: "/mushaf",
                        params: {
                          format: format.id,
                        },
                      })
                    }
                  >
                    <View
                      style={[
                        styles.bookCover,
                        format.linesPerPage === 16 && styles.bookCoverAlternate,
                      ]}
                    >
                      <View style={styles.bookBorder}>
                        <View style={styles.bookDiamond}>
                          <Text style={styles.bookNumber}>
                            {format.linesPerPage}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.bookSpine} />
                    </View>

                    <View style={styles.mushafRowContent}>
                      <Text style={styles.mushafRowTitle}>
                        {format.linesPerPage}-Line Mushaf
                      </Text>

                      <Text style={styles.mushafRowDescription}>
                        {format.publisher === "KFGQPC"
                          ? "King Fahd"
                          : format.publisher}
                        {" · "}
                        {format.totalPages} pages
                      </Text>

                      {!available && (
                        <Text style={styles.unavailableText}>Coming soon</Text>
                      )}
                    </View>

                    <MaterialCommunityIcons
                      name={available ? "chevron-right" : "clock-outline"}
                      size={24}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </ScrollView>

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
