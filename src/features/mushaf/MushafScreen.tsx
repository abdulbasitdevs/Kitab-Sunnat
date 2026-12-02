import { getMushafSource } from "./mushafSources";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import {
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";
import { BrandColors as COLORS } from "../../constants/theme";
import { styles } from "./MushafScreen.styles";

type MushafFormat = {
  id: "indopak-15" | "indopak-16";
  lines: number;
  description: string;
};

const mushafFormats: MushafFormat[] = [
  {
    id: "indopak-15",
    lines: 15,
    description: "Traditional 15-line Quran for daily recitation.",
  },
  {
    id: "indopak-16",
    lines: 16,
    description: "Traditional 16-line Quran for recitation and Hifz.",
  },
];

export default function MushafScreen() {
  const router = useRouter();

  function isFormatAvailable(format: MushafFormat) {
    return __DEV__ && Platform.OS === "web" && getMushafSource(format.id).available;
  }

  function openMushaf(format: MushafFormat) {
    if (!isFormatAvailable(format)) {
      return;
    }

    router.push({
      pathname: "/mushaf-reader",
      params: {
        format: format.id,
      },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <AppHeader
            title="Al Quran"
            arabicTitle="القرآن الكريم"
            onBack={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/quran-reading-mode");
              }
            }}
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Select Mushaf Format</Text>

          <Text style={styles.description}>
            Choose your preferred Quran layout for Arabic-only recitation.
          </Text>

          {mushafFormats.map((format) => {
            const available = isFormatAvailable(format);

            return (
              <TouchableOpacity
                key={format.id}
                style={[styles.formatCard, !available && { opacity: 0.65 }]}
                activeOpacity={0.8}
                disabled={!available}
                onPress={() => openMushaf(format)}
                accessibilityRole="button"
                accessibilityLabel={`${format.lines}-Line Quran`}
                accessibilityState={{
                  disabled: !available,
                }}
              >
                <View style={styles.iconBox}>
                  <MaterialCommunityIcons
                    name="book-open-page-variant-outline"
                    size={40}
                    color={COLORS.primary}
                  />
                </View>

                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>
                    {format.lines}-Line Quran
                  </Text>

                  <Text style={styles.cardSubtitle}>{getMushafSource(format.id).publisher === "KFGQPC" ? "KFGQPC Hafs Nastaleeq" : "Darussalam Indo-Pak"}</Text>

                  <Text style={styles.cardDescription}>
                    {format.description}
                  </Text>

                  {!available && (
                    <Text
                      style={[
                        styles.cardDescription,
                        { color: COLORS.primary },
                      ]}
                    >
                      Coming Soon
                    </Text>
                  )}
                </View>

                <MaterialCommunityIcons
                  name={available ? "chevron-right" : "clock-outline"}
                  size={23}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
