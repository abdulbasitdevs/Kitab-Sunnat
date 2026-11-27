import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";
import { BrandColors as COLORS } from "../../constants/theme";
import { styles } from "./MushafScreen.styles";

type MushafFormat = {
  id: string;
  lines: number;
  description: string;
};

const mushafFormats: MushafFormat[] = [
  {
    id: "indopak-13",
    lines: 13,
    description: "Traditional Quran with fewer lines per page.",
  },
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

  const [selectedFormat, setSelectedFormat] = useState<MushafFormat | null>(
    null,
  );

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
            const isSelected = selectedFormat?.id === format.id;

            return (
              <TouchableOpacity
                key={format.id}
                style={[styles.formatCard, isSelected && styles.selectedCard]}
                activeOpacity={0.8}
                onPress={() => setSelectedFormat(format)}
                accessibilityRole="button"
                accessibilityLabel={`${format.lines}-Line Quran`}
                accessibilityState={{
                  selected: isSelected,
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

                  <Text style={styles.cardSubtitle}>Indo-Pak Script</Text>

                  <Text style={styles.cardDescription}>
                    {format.description}
                  </Text>
                </View>

                <MaterialCommunityIcons
                  name={isSelected ? "check-circle" : "chevron-right"}
                  size={23}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            );
          })}

          {selectedFormat !== null && (
            <View style={styles.notice}>
              <MaterialCommunityIcons
                name="information-outline"
                size={24}
                color={COLORS.primary}
              />

              <Text style={styles.noticeText}>
                {selectedFormat.lines}-Line Quran selected. Verified Mushaf
                pages are not yet available.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
