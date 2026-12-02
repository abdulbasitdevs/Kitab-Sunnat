import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../components/AppHeader";
import { BrandColors as COLORS } from "../constants/theme";

import MushafReaderScreen from "../features/mushaf/MushafReaderScreen";

import {
  getMushafSource,
  type MushafFormatId,
} from "../features/mushaf/mushafSources";

import { isMushafStorageAvailable } from "../features/mushaf/mushafStorage";

export default function MushafReaderRoute() {
  const router = useRouter();

  const { format } = useLocalSearchParams<{
    format?: string;
  }>();

  const formatId: MushafFormatId | null =
    format === "indopak-15" || format === "indopak-16" ? format : null;

  const source = formatId ? getMushafSource(formatId) : null;

  const isAvailable = formatId !== null && isMushafStorageAvailable(formatId);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/mushaf");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <AppHeader
            title={source?.title ?? "Mushaf Reader"}
            arabicTitle="القرآن الكريم"
            onBack={goBack}
          />
        </View>

        {isAvailable && formatId ? (
          <MushafReaderScreen key={formatId} format={formatId} />
        ) : (
          <View style={styles.noticeContainer}>
            <Text style={styles.noticeTitle}>Mushaf Reader</Text>

            <Text style={styles.noticeText}>
              This Mushaf format is not yet available on this platform.
            </Text>

            <Pressable style={styles.backButton} onPress={goBack}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },

  container: {
    flex: 1,
    width: "100%",
    backgroundColor: COLORS.background,
  },

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
  },

  noticeContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 14,
  },

  noticeTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.primary,
  },

  noticeText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    color: COLORS.muted,
  },

  backButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },

  backButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
