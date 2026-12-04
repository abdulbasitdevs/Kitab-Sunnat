import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BrandColors as COLORS } from "../constants/theme";

import MushafReaderScreen from "../features/mushaf/MushafReaderScreen";

import type { MushafFormatId } from "../features/mushaf/mushafSources";

import { isMushafStorageAvailable } from "../features/mushaf/mushafStorage";

export default function MushafReaderRoute() {
  const router = useRouter();

  const { format, page, mode, number, name } = useLocalSearchParams<{
    format?: string;
    page?: string;
    mode?: string;
    number?: string;
    name?: string;
  }>();

  const formatId: MushafFormatId | null =
    format === "indopak-15" || format === "indopak-16" ? format : null;

  const isAvailable = formatId !== null && isMushafStorageAvailable(formatId);
  const requestedPage = Number(page);
  const selectedNumber = Number(number);

  const initialPage =
    Number.isInteger(requestedPage) && requestedPage >= 1 ? requestedPage : 1;

  const readingContext:
    | {
        mode: "surah" | "parah";
        number: number;
        name: string;
      }
    | undefined =
    (mode === "surah" || mode === "parah") &&
    Number.isInteger(selectedNumber) &&
    selectedNumber >= 1 &&
    selectedNumber <= (mode === "surah" ? 114 : 30) &&
    typeof name === "string" &&
    name.trim().length > 0
      ? {
          mode,
          number: selectedNumber,
          name,
        }
      : undefined;

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else if (formatId) {
      router.replace({
        pathname: "/mushaf",
        params: {
          format: formatId,
        },
      });
    } else {
      router.replace("/quran-reading-mode");
    }
  }

  if (isAvailable && formatId) {
    return (
      <View style={styles.readerContainer}>
        <MushafReaderScreen
          key={`${formatId}-${initialPage}-${mode ?? ""}-${number ?? ""}`}
          format={formatId}
          onBack={goBack}
          initialPage={initialPage}
          readingContext={readingContext}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.noticeContainer}>
        <Text style={styles.noticeTitle}>Mushaf Reader</Text>

        <Text style={styles.noticeText}>
          This Mushaf format is not yet available on this platform.
        </Text>

        <Pressable style={styles.backButton} onPress={goBack}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  readerContainer: {
    flex: 1,
    width: "100%",
    backgroundColor: "#FFFFFF",
  },

  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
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
