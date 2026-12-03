import { Image } from "expo-image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppFonts } from "../../constants/theme";

import {
  loadMushafManifest,
  type MushafManifest,
  type MushafPage,
} from "./mushafManifest";

import parahData from "../../data/quran/parahs.json";
import arabicNames from "../../data/quran/surah-arabic-names.json";
import surahData from "../../data/quran/surahs.json";
import { getMushafContextNumber } from "./mushafPageMapping";
import type { MushafFormatId } from "./mushafSources";
type ReadingContext = {
  mode: "surah" | "parah";
  number: number;
  name: string;
};

type Props = {
  format: MushafFormatId;
  onBack: () => void;
  initialPage?: number;
  readingContext?: ReadingContext;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.1;

const PRIMARY_COLOR = "#064E3B";
const SECONDARY_COLOR = "#235F4B";
const GOLD_COLOR = "#E1D2A2";

const PAGE_POPUP_DURATION = 1000;
const HEADER_HEIGHT = 36;

function getWidthRatio(item: MushafPage, format: MushafFormatId) {
  if (format !== "indopak-15") {
    return 1;
  }

  const sideMargin = 85;
  const referenceFrameWidth = 1207;

  const frameWidth = item.width - sideMargin * 2;

  if (frameWidth <= 0) {
    return 1;
  }

  return (
    (item.width / frameWidth) *
    (referenceFrameWidth / (referenceFrameWidth + sideMargin * 2))
  );
}

export default function MushafReaderScreen({
  format,
  onBack,
  initialPage = 1,
  readingContext,
}: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const horizontalScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const popupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [manifest, setManifest] = useState<MushafManifest | null>(null);

  const [zoom, setZoom] = useState(MIN_ZOOM);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [popupPage, setPopupPage] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [viewabilityConfig] = useState(() => ({
    viewAreaCoveragePercentThreshold: 50,
  }));

  const onViewableItemsChanged = useCallback(
    ({
      viewableItems,
    }: {
      viewableItems: {
        item: MushafPage;
        isViewable: boolean;
      }[];
    }) => {
      const visiblePage = viewableItems.find((item) => item.isViewable);

      if (visiblePage) {
        setCurrentPage(visiblePage.item.page);
      }
    },
    [],
  );
  const maximumWidthRatio = useMemo(() => {
    if (!manifest) {
      return 1;
    }

    return manifest.pages.reduce(
      (maximum, item) => Math.max(maximum, getWidthRatio(item, format)),
      1,
    );
  }, [manifest, format]);

  const pageWidth = (Math.min(width, 650) / maximumWidthRatio) * zoom;

  const readerWidth = Math.max(width, pageWidth * maximumWidthRatio);
  const pageLayouts = useMemo(() => {
    const layouts: {
      length: number;
      offset: number;
      index: number;
    }[] = [];

    for (const [index, item] of (manifest?.pages ?? []).entries()) {
      const displayWidth = pageWidth * getWidthRatio(item, format);
      const height = displayWidth * (item.height / item.width);

      const previous = layouts[index - 1];

      layouts.push({
        length: height + 4,
        offset: previous ? previous.offset + previous.length : 0,
        index,
      });
    }

    return layouts;
  }, [manifest, pageWidth, format]);

  const initialScrollIndex = manifest
    ? Math.max(0, Math.min(initialPage - 1, manifest.pages.length - 1))
    : 0;
  const activeReadingContext = useMemo(() => {
    if (!readingContext) {
      return undefined;
    }

    const number = getMushafContextNumber(
      format,
      readingContext.mode,
      currentPage,
      readingContext.number,
    );

    if (number === null) {
      return readingContext;
    }

    if (readingContext.mode === "surah") {
      const surah = surahData.find((item) => item.id === number);

      const arabicName = arabicNames.data
        .find((item) => item.number === number)
        ?.name.replace(/^سُورَةُ\s+/, "");

      return {
        mode: readingContext.mode,
        number,
        name: arabicName ?? surah?.name ?? readingContext.name,
      };
    }

    const parah = parahData.find((item) => item.id === number);

    return {
      mode: readingContext.mode,
      number,
      name: parah?.name ?? readingContext.name,
    };
  }, [format, readingContext, currentPage]);

  const headerTitle = activeReadingContext
    ? `${activeReadingContext.number} ${activeReadingContext.name}`
    : format === "indopak-15"
      ? "15-Line Quran"
      : "16-Line Quran";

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

  function showPagePopup(page: number) {
    if (popupTimerRef.current !== null) {
      clearTimeout(popupTimerRef.current);
    }

    setPopupPage(page);

    popupTimerRef.current = setTimeout(() => {
      setPopupPage(null);
      popupTimerRef.current = null;
    }, PAGE_POPUP_DURATION);
  }

  function handlePagePress(page: number) {
    showPagePopup(page);
  }
  useEffect(() => {
    let active = true;

    loadMushafManifest(format)
      .then((result) => {
        if (active) {
          setManifest(result);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load Mushaf.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;

      if (popupTimerRef.current !== null) {
        clearTimeout(popupTimerRef.current);
        popupTimerRef.current = null;
      }
    };
  }, [format]);

  useEffect(() => {
    const centerOffset = Math.max(0, (readerWidth - width) / 2);

    const frame = requestAnimationFrame(() => {
      horizontalScrollRef.current?.scrollTo({
        x: centerOffset,
        animated: false,
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [readerWidth, width]);

  if (loading) {
    return (
      <View style={styles.center}>
        <StatusBar hidden={false} />

        <ActivityIndicator size="large" color={PRIMARY_COLOR} />

        <Text style={styles.statusText}>Loading Mushaf...</Text>

        <Pressable onPress={onBack} style={styles.noticeBackButton}>
          <Text style={styles.noticeBackText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  if (error || !manifest) {
    return (
      <View style={styles.center}>
        <StatusBar hidden={false} />

        <Text style={styles.errorText}>
          {error ?? "Mushaf is unavailable."}
        </Text>

        <Pressable onPress={onBack} style={styles.noticeBackButton}>
          <Text style={styles.noticeBackText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden animated />

      {/* Mushaf reading area */}

      <ScrollView
        ref={horizontalScrollRef}
        horizontal
        nestedScrollEnabled
        scrollEnabled={readerWidth > width}
        showsHorizontalScrollIndicator={false}
        style={[
          styles.horizontalScroll,
          {
            marginTop: insets.top + HEADER_HEIGHT,
          },
        ]}
        contentContainerStyle={{
          minWidth: width,
        }}
      >
        <FlatList
          key={format}
          data={manifest.pages}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          initialScrollIndex={initialScrollIndex}
          getItemLayout={(_, index) => pageLayouts[index]}
          keyExtractor={(item) => String(item.page)}
          style={{
            width: readerWidth,
            flex: 1,
          }}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          initialNumToRender={2}
          maxToRenderPerBatch={3}
          windowSize={5}
          extraData={pageWidth}
          renderItem={({ item }) => {
            const displayWidth = pageWidth * getWidthRatio(item, format);

            const pageHeight = displayWidth * (item.height / item.width);

            return (
              <Pressable
                onPress={() => handlePagePress(item.page)}
                accessibilityRole="button"
                accessibilityLabel={
                  `Quran page ${item.page}. ` + "Tap to show reader controls."
                }
                style={[
                  styles.page,
                  {
                    width: displayWidth,
                    height: pageHeight,
                  },
                ]}
              >
                <Image
                  source={{
                    uri: item.uri,
                  }}
                  style={styles.image}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  recyclingKey={`${format}-${item.page}`}
                  transition={0}
                  accessibilityLabel={`Quran page ${item.page}`}
                />
              </Pressable>
            );
          }}
        />
      </ScrollView>

      {/* Compact floating header */}

      <View
        style={[
          styles.header,
          {
            top: insets.top,
            left: insets.left,
            right: insets.right,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={4}
            style={styles.backButton}
          >
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        </View>

        <View style={styles.headerCenter}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={[
              styles.headerTitle,
              readingContext && styles.arabicHeaderTitle,
            ]}
          >
            {headerTitle}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <View style={styles.zoomControls}>
            <Pressable
              onPress={resetZoom}
              accessibilityRole="button"
              accessibilityLabel="Reset zoom"
              hitSlop={3}
              style={styles.zoomLabelButton}
            >
              <Text style={styles.zoomLabel}>{Math.round(zoom * 100)}%</Text>
            </Pressable>

            <Pressable
              onPress={zoomOut}
              disabled={zoom <= MIN_ZOOM}
              accessibilityRole="button"
              accessibilityLabel="Zoom out"
              hitSlop={3}
              style={[
                styles.zoomButton,
                zoom <= MIN_ZOOM && styles.disabledButton,
              ]}
            >
              <Text style={styles.zoomSign}>−</Text>
            </Pressable>

            <Pressable
              onPress={zoomIn}
              disabled={zoom >= MAX_ZOOM}
              accessibilityRole="button"
              accessibilityLabel="Zoom in"
              hitSlop={3}
              style={[
                styles.zoomButton,
                zoom >= MAX_ZOOM && styles.disabledButton,
              ]}
            >
              <Text style={styles.zoomSign}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Temporary page number overlay */}

      {popupPage !== null && (
        <View
          pointerEvents="none"
          style={[
            styles.pagePopup,
            {
              top: insets.top + HEADER_HEIGHT + 2,
              left: insets.left + 4,
            },
          ]}
        >
          <Text style={styles.pagePopupText}>Page {popupPage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  horizontalScroll: {
    flex: 1,
  },

  listContent: {
    alignItems: "center",
    paddingTop: 0,
    paddingBottom: 0,
  },

  page: {
    backgroundColor: "#FFFFFF",
    marginBottom: 4,
    overflow: "hidden",
  },

  image: {
    width: "100%",
    height: "100%",
  },

  /* Compact header */

  header: {
    position: "absolute",
    zIndex: 30,
    elevation: 4,
    height: HEADER_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    backgroundColor: PRIMARY_COLOR,
  },

  headerLeft: {
    flex: 1,
    alignItems: "flex-start",
    justifyContent: "center",
  },

  headerCenter: {
    flex: 1.4,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 2,
  },

  headerRight: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "center",
  },

  backButton: {
    backgroundColor: SECONDARY_COLOR,
    borderRadius: 4,
    minHeight: 25,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  backText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },

  headerTitle: {
    color: GOLD_COLOR,
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },

  arabicHeaderTitle: {
    fontFamily: AppFonts.urdu,
    fontSize: 15,
    fontWeight: "400",
    lineHeight: 32,
  },

  /* Zoom controls */

  zoomControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 4,
    paddingVertical: 2,
    backgroundColor: "#FFFFFF",
    borderRadius: 4,
  },

  zoomLabelButton: {
    minHeight: 23,
    justifyContent: "center",
    paddingHorizontal: 2,
  },

  zoomLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: PRIMARY_COLOR,
  },

  zoomButton: {
    width: 23,
    height: 23,
    backgroundColor: "#E5EDE2",
    borderRadius: 3,
    justifyContent: "center",
    alignItems: "center",
  },

  zoomSign: {
    color: PRIMARY_COLOR,
    fontSize: 19,
    fontWeight: "600",
    lineHeight: 22,
  },

  disabledButton: {
    opacity: 0.4,
  },

  /* Page number popup */

  pagePopup: {
    position: "absolute",
    zIndex: 40,
    elevation: 5,
    backgroundColor: "rgba(229,237,226,0.96)",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },

  pagePopupText: {
    fontSize: 10,
    fontWeight: "500",
    color: PRIMARY_COLOR,
  },

  /* Loading and error states */

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    padding: 20,
    gap: 12,
  },

  statusText: {
    fontSize: 14,
    color: "#555555",
  },

  errorText: {
    fontSize: 14,
    color: "#B91C1C",
    textAlign: "center",
  },

  noticeBackButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: PRIMARY_COLOR,
  },

  noticeBackText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
});
