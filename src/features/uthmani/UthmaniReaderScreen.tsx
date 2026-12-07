import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";

import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { getIndoPakParahBoundary } from "../../data/quran/indopakParahBoundaries";
import parahData from "../../data/quran/parahs.json";

import {
  getAllSurahs,
  getAyah,
  getAyahsByRange,
  getAyahsBySurah,
  type QuranAyah,
  type QuranSurah,
} from "../../database/repositories/quranRepository";

import UthmaniPage from "./UthmaniPage";

import { MUSHAF_LAYOUT } from "./UthmaniPage.styles";

import { useUthmaniPagination } from "./useUthmaniPagination";

import { useUthmaniTextMeasurer } from "./useUthmaniTextMeasurer";

import { styles, UTHMANI_COLORS } from "./UthmaniReaderScreen.styles";

// ==========================================
// READER CONTENT
// ==========================================

type ReaderContent = {
  ayahs: QuranAyah[];
  surahs: QuranSurah[];
  bismillah: string;
};

const EMPTY_AYAHS: QuranAyah[] = [];

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.1;

// ==========================================
// INDO-PAK PARAH CONTENT
// ==========================================

async function getUthmaniParahAyahs(parahId: number): Promise<QuranAyah[]> {
  const boundary = getIndoPakParahBoundary(parahId);

  if (!boundary) {
    throw new Error("Invalid Parah number.");
  }

  const ayahs = await getAyahsByRange(boundary.startAyahId, boundary.endAyahId);

  if (
    ayahs.length !== boundary.totalAyahs ||
    ayahs.some((ayah, index) => ayah.id !== boundary.startAyahId + index)
  ) {
    throw new Error("Parah content verification failed.");
  }

  return ayahs;
}

// ==========================================
// PAGE WIDTH CALCULATION
// ==========================================

const PAGE_HORIZONTAL_INSET =
  2 *
  (MUSHAF_LAYOUT.pagePadding +
    MUSHAF_LAYOUT.outerBorder +
    MUSHAF_LAYOUT.outerPadding +
    MUSHAF_LAYOUT.decorativeBorder +
    MUSHAF_LAYOUT.decorativePadding +
    MUSHAF_LAYOUT.innerBorder +
    MUSHAF_LAYOUT.innerPadding);

// ==========================================
// UTHMANI READER
// ==========================================

export default function UthmaniReaderScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    surahId?: string;
    juzId?: string;
  }>();

  const isJuzMode = params.juzId !== undefined;

  const selectedId = Number(isJuzMode ? params.juzId : params.surahId);

  const [content, setContent] = useState<ReaderContent | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const [readerWidth, setReaderWidth] = useState(0);

  const [zoom, setZoom] = useState(MIN_ZOOM);

  const horizontalScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // ========================================
  // PLATFORM TEXT MEASUREMENT
  // ========================================

  const fontSize = Math.max(18, Math.min(26, Math.round(readerWidth * 0.055)));

  const lineHeight = Math.round(fontSize * 1.7);

  const measurement = useUthmaniTextMeasurer(fontSize);

  const availableWidth = Math.max(0, readerWidth - PAGE_HORIZONTAL_INSET - 2);

  const zoomedReaderWidth = readerWidth * zoom;

  // ========================================
  // HORIZONTAL ZOOM CENTERING
  // ========================================

  useEffect(() => {
    const centerOffset = Math.max(0, (zoomedReaderWidth - readerWidth) / 2);

    const frame = requestAnimationFrame(() => {
      horizontalScrollRef.current?.scrollTo({
        x: centerOffset,
        animated: false,
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [zoomedReaderWidth, readerWidth]);

  // ========================================
  // GENERATE SELECTED SECTION PAGES
  // ========================================

  const pagination = useUthmaniPagination({
    ayahs: content?.ayahs ?? EMPTY_AYAHS,
    bismillah: content?.bismillah ?? "",
    availableWidth,
    measureText: measurement.measureText,
  });

  // ========================================
  // LOAD SELECTED QURAN CONTENT
  // ========================================

  useEffect(() => {
    let active = true;

    async function loadContent() {
      setLoading(true);
      setError("");
      setContent(null);

      try {
        const totalSections = isJuzMode ? 30 : 114;

        if (
          !Number.isInteger(selectedId) ||
          selectedId < 1 ||
          selectedId > totalSections
        ) {
          throw new Error("Invalid Quran section.");
        }

        const [ayahs, surahs, bismillah] = await Promise.all([
          isJuzMode
            ? getUthmaniParahAyahs(selectedId)
            : getAyahsBySurah(selectedId),

          getAllSurahs(),

          getAyah(1, 1),
        ]);

        if (
          ayahs.length === 0 ||
          surahs.length !== 114 ||
          !bismillah?.text_arabic
        ) {
          throw new Error("Quran content is incomplete.");
        }

        if (!active) return;

        setContent({
          ayahs,
          surahs,
          bismillah: bismillah.text_arabic,
        });
      } catch (cause) {
        if (active) {
          if (__DEV__) {
            console.error("Uthmani Quran loading failed:", cause);
          }

          setError("Unable to load Quran content.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadContent();

    return () => {
      active = false;
    };
  }, [selectedId, isJuzMode, retry]);

  // ========================================
  // HEADER INFORMATION
  // ========================================

  const selectedSurah = content?.surahs.find(
    (surah) => surah.id === selectedId,
  );

  const selectedParah = parahData.find((parah) => parah.id === selectedId);

  const headerTitle = isJuzMode
    ? `${selectedId}. ${selectedParah?.name ?? "Parah"}`
    : selectedSurah
      ? `${selectedSurah.id}. ${selectedSurah.name_arabic}`
      : "Al Quran";

  // ========================================
  // LOADING AND ERROR STATES
  // ========================================

  const readerError = error || measurement.error || pagination.error;

  const readerLoading = loading || measurement.loading || pagination.loading;

  // ========================================
  // BACK NAVIGATION
  // ========================================

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/uthmani");
    }
  };

  // ========================================
  // ZOOM CONTROLS
  // ========================================

  const zoomIn = () => {
    setZoom((value) =>
      Math.min(MAX_ZOOM, Number((value + ZOOM_STEP).toFixed(2))),
    );
  };

  const zoomOut = () => {
    setZoom((value) =>
      Math.max(MIN_ZOOM, Number((value - ZOOM_STEP).toFixed(2))),
    );
  };

  const resetZoom = () => {
    setZoom(MIN_ZOOM);
  };

  // ========================================
  // READER UI
  // ========================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <View
        style={styles.container}
        onLayout={(event) => {
          const width = Math.floor(event.nativeEvent.layout.width);

          setReaderWidth((previous) => (previous === width ? previous : width));
        }}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              onPress={handleBack}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.headerCenter}>
            <Text
              style={styles.headerTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {headerTitle}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.zoomControls}>
              <TouchableOpacity
                onPress={resetZoom}
                style={styles.zoomLabelButton}
                accessibilityRole="button"
                accessibilityLabel="Reset zoom"
              >
                <Text style={styles.zoomLabel}>{Math.round(zoom * 100)}%</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={zoomOut}
                disabled={zoom <= MIN_ZOOM}
                accessibilityRole="button"
                accessibilityLabel="Zoom out"
                style={[
                  styles.zoomButton,
                  zoom <= MIN_ZOOM && styles.disabledButton,
                ]}
              >
                <Text style={styles.zoomSign}>−</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={zoomIn}
                disabled={zoom >= MAX_ZOOM}
                accessibilityRole="button"
                accessibilityLabel="Zoom in"
                style={[
                  styles.zoomButton,
                  zoom >= MAX_ZOOM && styles.disabledButton,
                ]}
              >
                <Text style={styles.zoomSign}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {measurement.measurementView}

        {readerError ? (
          <View style={styles.centerState}>
            <Text style={styles.errorTitle}>Unable to Load Quran</Text>

            <Text style={styles.errorText}>{readerError}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => setRetry((value) => value + 1)}
              accessibilityRole="button"
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : readerLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={UTHMANI_COLORS.primary} />

            <Text style={styles.loadingText}>Preparing Quran pages...</Text>
          </View>
        ) : (
          <ScrollView
            ref={horizontalScrollRef}
            horizontal
            nestedScrollEnabled
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalScroll}
            contentContainerStyle={{
              minWidth: readerWidth,
            }}
          >
            <ScrollView
              key={`${isJuzMode ? "parah" : "surah"}-${selectedId}`}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={[
                styles.readerContent,
                {
                  width: zoomedReaderWidth,
                },
              ]}
              contentContainerStyle={styles.listContent}
            >
              {pagination.pages.map((page) => (
                <UthmaniPage
                  key={page.number}
                  page={page}
                  surahs={content?.surahs ?? []}
                  pageWidth={readerWidth}
                  zoom={zoom}
                  fontSize={fontSize}
                  lineHeight={lineHeight}
                />
              ))}
            </ScrollView>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
