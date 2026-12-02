import { Image } from "expo-image";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import {
  loadMushafManifest,
  type MushafManifest,
  type MushafPage,
} from "./mushafManifest";

import type { MushafFormatId } from "./mushafSources";

type Props = {
  format: MushafFormatId;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.1;

export default function MushafReaderScreen({ format }: Props) {
  const { width } = useWindowDimensions();

  const horizontalScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [manifest, setManifest] = useState<MushafManifest | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sideMargin = format === "indopak-15" ? 85 : 0;
  const referenceFrameWidth = 1207;

  const getWidthRatio = (item: MushafPage) => {
    if (format !== "indopak-15") {
      return 1;
    }

    const frameWidth = item.width - sideMargin * 2;

    if (frameWidth <= 0) {
      return 1;
    }

    return (
      (item.width / frameWidth) *
      (referenceFrameWidth / (referenceFrameWidth + sideMargin * 2))
    );
  };

  const maximumWidthRatio = manifest
    ? manifest.pages.reduce(
        (maximum, item) => Math.max(maximum, getWidthRatio(item)),
        1,
      )
    : 1;

  const pageWidth = (Math.min(width, 650) / maximumWidthRatio) * zoom;

  const readerWidth = Math.max(width, pageWidth * maximumWidthRatio);

  const zoomIn = () => {
    setZoom((value) => Math.min(MAX_ZOOM, value + ZOOM_STEP));
  };

  const zoomOut = () => {
    setZoom((value) => Math.max(MIN_ZOOM, value - ZOOM_STEP));
  };

  const resetZoom = () => {
    setZoom(MIN_ZOOM);

    horizontalScrollRef.current?.scrollTo({
      x: 0,
      animated: false,
    });
  };

  useEffect(() => {
    let active = true;

    setManifest(null);
    setLoading(true);
    setError(null);
    setCurrentPage(1);
    setZoom(MIN_ZOOM);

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

  const viewabilityConfig = useRef({
    viewAreaCoveragePercentThreshold: 10,
  }).current;

  const onViewableItemsChanged = useRef(
    ({
      viewableItems,
    }: {
      viewableItems: {
        item: MushafPage;
        isViewable: boolean;
      }[];
    }) => {
      const first = viewableItems.find((item) => item.isViewable);

      if (first?.item) {
        setCurrentPage(first.item.page);
      }
    },
  ).current;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#176B52" />

        <Text style={styles.statusText}>Loading Mushaf...</Text>
      </View>
    );
  }

  if (error || !manifest) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {error ?? "Mushaf is unavailable."}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageNumber}>
          Page {currentPage} / {manifest.totalPages}
        </Text>

        <View style={styles.zoomControls}>
          <Pressable
            onPress={zoomOut}
            disabled={zoom <= MIN_ZOOM}
            accessibilityRole="button"
            accessibilityLabel="Zoom out"
            style={[
              styles.zoomButton,
              zoom <= MIN_ZOOM && styles.disabledButton,
            ]}
          >
            <Text style={styles.zoomButtonText}>−</Text>
          </Pressable>

          <Pressable
            onPress={resetZoom}
            accessibilityRole="button"
            accessibilityLabel="Reset zoom"
            style={styles.zoomResetButton}
          >
            <Text style={styles.zoomPercentage}>{Math.round(zoom * 100)}%</Text>
          </Pressable>

          <Pressable
            onPress={zoomIn}
            disabled={zoom >= MAX_ZOOM}
            accessibilityRole="button"
            accessibilityLabel="Zoom in"
            style={[
              styles.zoomButton,
              zoom >= MAX_ZOOM && styles.disabledButton,
            ]}
          >
            <Text style={styles.zoomButtonText}>+</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        ref={horizontalScrollRef}
        horizontal
        nestedScrollEnabled
        scrollEnabled={readerWidth > width}
        showsHorizontalScrollIndicator={false}
        style={styles.horizontalScroll}
        contentContainerStyle={{
          minWidth: width,
        }}
      >
        <FlatList
          key={format}
          data={manifest.pages}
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
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          renderItem={({ item }) => {
            const displayWidth = pageWidth * getWidthRatio(item);

            const pageHeight = displayWidth * (item.height / item.width);

            return (
              <View
                style={[
                  styles.page,
                  {
                    width: displayWidth,
                    height: pageHeight,
                  },
                ]}
              >
                <Image
                  source={{ uri: item.uri }}
                  style={styles.image}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  recyclingKey={`${format}-${item.page}`}
                  transition={0}
                  accessibilityLabel={`Quran page ${item.page}`}
                />
              </View>
            );
          }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EEEEEE",
  },

  pageHeader: {
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#DDDDDD",
  },

  pageNumber: {
    fontSize: 13,
    fontWeight: "600",
    color: "#333333",
  },

  zoomControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  zoomButton: {
    width: 30,
    height: 30,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF4F0",
  },

  zoomButtonText: {
    fontSize: 22,
    fontWeight: "600",
    color: "#176B52",
    lineHeight: 26,
  },

  zoomResetButton: {
    minWidth: 52,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  zoomPercentage: {
    fontSize: 12,
    fontWeight: "600",
    color: "#176B52",
  },

  disabledButton: {
    opacity: 0.35,
  },

  horizontalScroll: {
    flex: 1,
  },

  listContent: {
    alignItems: "center",
    paddingTop: 2,
    paddingBottom: 2,
  },

  page: {
    backgroundColor: "#FFFFFF",
    marginBottom: 5,
    overflow: "hidden",
  },

  image: {
    width: "100%",
    height: "100%",
  },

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
});
