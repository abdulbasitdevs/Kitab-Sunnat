import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";

import { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { BrandColors as COLORS } from "../../constants/theme";

import {
  getHadithCollections,
  getHadithKitabs,
  getHadithsByKitab,
  type HadithCollection,
  type HadithRecord,
} from "../../database/repositories/hadithRepository";

import HadithCard, { type HadithLanguage } from "./components/HadithCard";

import { readerStyles } from "./HadithReaderScreen.styles";
import { styles } from "./HadithScreen.styles";

import { toggleHadithBookmark } from "./hadithBookmarksStorage";
import { useHadithBookmarks } from "./useHadithBookmarks";

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 20;

// ==========================================
// TYPES
// ==========================================

type HadithReaderScreenProps = {
  editionId: string;
  kitabId: string;
  language: HadithLanguage;
};

// ==========================================
// HADITH READER SCREEN
// ==========================================

export default function HadithReaderScreen({
  editionId,
  kitabId,
  language,
}: HadithReaderScreenProps) {
  const router = useRouter();

  // ========================================
  // READER STATE
  // ========================================

  const [collection, setCollection] = useState<HadithCollection | null>(null);

  const [hadiths, setHadiths] = useState<HadithRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const [notice, setNotice] = useState("");

  // ========================================
  // PAGINATION STATE
  // ========================================

  const [hasMore, setHasMore] = useState(false);

  const [loadingMore, setLoadingMore] = useState(false);

  const [pageError, setPageError] = useState("");

  const nextOffset = useRef(0);

  const moreAvailable = useRef(false);

  const pageRequestActive = useRef(false);

  // ========================================
  // COLLECTION-SPECIFIC BOOKMARK STATE
  // ========================================

  const { bookmarkIds, bookmarkError, reloadBookmarks } =
    useHadithBookmarks(editionId);

  const bookmarkRequests = useRef(new Set<string>());

  // ========================================
  // HADITH OPTIONS STATE
  // ========================================

  const [selectedHadith, setSelectedHadith] = useState<HadithRecord | null>(
    null,
  );

  // ========================================
  // LOAD COLLECTION, KITAB AND FIRST PAGE
  // ========================================

  useEffect(() => {
    let active = true;

    async function loadReader() {
      try {
        const [collections, kitabs, records] = await Promise.all([
          getHadithCollections(),

          getHadithKitabs(editionId),

          getHadithsByKitab(editionId, kitabId, PAGE_SIZE, 0),
        ]);

        if (!active) return;

        const selectedCollection = collections.find(
          (item) => item.editionId === editionId,
        );

        const selectedKitab = kitabs.find((item) => item.id === kitabId);

        if (!selectedCollection) {
          throw new Error("Hadith collection not found.");
        }

        if (!selectedKitab) {
          throw new Error("Hadith Kitab not found.");
        }

        setCollection(selectedCollection);

        setHadiths(records);

        nextOffset.current = records.length;

        moreAvailable.current = records.length === PAGE_SIZE;

        setHasMore(moreAvailable.current);

        setError("");
        setLoading(false);
      } catch (cause) {
        if (!active) return;

        console.error("Hadith reader loading failed:", cause);

        setError("Unable to load Ahadith.");

        setLoading(false);
      }
    }

    void loadReader();

    return () => {
      active = false;
    };
  }, [editionId, kitabId, retry]);

  // ========================================
  // RETRY INITIAL LOAD
  // ========================================

  const retryLoading = () => {
    setError("");
    setLoading(true);
    setRetry((previous) => previous + 1);
  };

  // ========================================
  // LOAD NEXT PAGE
  // ========================================

  const loadMore = async () => {
    if (loading || !moreAvailable.current || pageRequestActive.current) {
      return;
    }

    pageRequestActive.current = true;

    setLoadingMore(true);
    setPageError("");

    try {
      const records = await getHadithsByKitab(
        editionId,
        kitabId,
        PAGE_SIZE,
        nextOffset.current,
      );

      nextOffset.current += records.length;

      setHadiths((previous) => [...previous, ...records]);

      moreAvailable.current = records.length === PAGE_SIZE;

      setHasMore(moreAvailable.current);
    } catch (cause) {
      console.error("Hadith pagination failed:", cause);

      setPageError("Unable to load more Ahadith.");
    } finally {
      pageRequestActive.current = false;

      setLoadingMore(false);
    }
  };

  // ========================================
  // COLLECTION DISPLAY NAME — ENGLISH
  // ========================================

  const bookName =
    collection?.id === "sahih_bukhari"
      ? "Sahih Bukhari"
      : collection?.id === "sahih_muslim"
        ? "Sahih Muslim"
        : (collection?.nameEnglish ?? "Hadith");

  // ========================================
  // COLLECTION DISPLAY NAME — URDU
  // ========================================

  const bookNameUrdu = collection?.nameUrdu ?? bookName;

  // ========================================
  // HADITH GRADING
  // ========================================

  const getGradeLabel = (item: HadithRecord): string | undefined => {
    // SAHIH BUKHARI

    if (collection?.id === "muwatta_malik_yahya") {
      if (!item.grade) return undefined;

      return item.gradeBy
        ? item.gradeBy + " — " + item.grade
        : item.grade;
    }

    if (collection?.id === "sahih_bukhari") {
      return "صحیح";
    }

    // SAHIH MUSLIM — MAIN COLLECTION

    if (
      collection?.id === "sahih_muslim" &&
      item.editionId === "sahih_muslim_iub"
    ) {
      const number = Number(item.hadithNumber);

      // Muqaddimah records 1–92 are excluded
      // from automatic collection-based grading.

      if (Number.isSafeInteger(number) && number >= 93 && number <= 7563) {
        return "صحیح";
      }
    }

    // SUNAN ABU DAWOOD AND SUNAN IBN MAJAH

    if (collection?.id === "sunan_abu_dawood" || collection?.id === "sunan_ibn_majah" || collection?.id === "sunan_nasai" || collection?.id === "jami_tirmidhi") {
      if (!item.grade || !item.gradeBy) {
        return collection?.id === "jami_tirmidhi" ? "زیرِ تحقیق" : "دستیاب نہیں";
      }

      return `${item.gradeBy}: ${item.grade}`;
    }

    return undefined;
  };

  // ========================================
  // BOOKMARK TOGGLE — SHARED STORAGE
  // ========================================

  const toggleBookmark = async (hadithId: string) => {
    if (bookmarkIds === null) {
      setNotice("Hadith bookmarks are not ready.");

      return;
    }

    if (bookmarkRequests.current.has(hadithId)) {
      return;
    }

    bookmarkRequests.current.add(hadithId);

    try {
      await toggleHadithBookmark(hadithId);
    } catch (cause) {
      console.error("Hadith bookmark update failed:", cause);

      setNotice("Unable to update Hadith bookmark.");
    } finally {
      bookmarkRequests.current.delete(hadithId);
    }
  };

  // ========================================
  // COPY HADITH
  // ========================================

  const copyText = async (value: string) => {
    try {
      const copied = await Clipboard.setStringAsync(value);

      if (!copied) {
        throw new Error("Clipboard operation failed.");
      }

      setNotice("Hadith copied.");
    } catch (cause) {
      console.error("Hadith copy failed:", cause);

      setNotice("Unable to copy Hadith.");
    }
  };

  // ========================================
  // COPY FROM OPTIONS MENU
  // ========================================

  const copyFromOptions = (mode: "urdu" | "arabic" | "both") => {
    if (!selectedHadith) return;

    const gradeLabel = getGradeLabel(selectedHadith);

    const parts: string[] = [];

    if (mode === "arabic" || mode === "both") {
      parts.push(selectedHadith.arabicWithSanad);
    }

    if (mode === "urdu" || mode === "both") {
      parts.push(selectedHadith.urduWithoutSanad);
    }

    parts.push(
      `Book: ${bookName}`,
      `Hadith No. ${selectedHadith.hadithNumber ?? "—"}`,
    );

    if (gradeLabel) {
      parts.push(`درجہ: ${gradeLabel}`);
    }

    setSelectedHadith(null);

    void copyText(parts.join("\n\n"));
  };

  // ========================================
  // RENDER INDIVIDUAL HADITH
  // ========================================

  const renderHadith = (item: HadithRecord) => (
    <HadithCard
      hadith={item}
      bookName={bookName}
      bookNameUrdu={bookNameUrdu}
      language={language}
      gradeLabel={getGradeLabel(item)}
      isBookmarked={bookmarkIds?.includes(item.id) ?? false}
      onBookmarkPress={() => void toggleBookmark(item.id)}
      onCopyPress={(value) => void copyText(value)}
      onOptionsPress={() => setSelectedHadith(item)}
    />
  );

  // ========================================
  // PAGINATION FOOTER
  // ========================================

  const renderListFooter = () => {
    if (hadiths.length === 0) {
      return null;
    }

    return (
      <View style={readerStyles.listFooter}>
        {loadingMore ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : hasMore ? (
          <>
            {pageError !== "" && (
              <Text style={readerStyles.footerText}>{pageError}</Text>
            )}

            <TouchableOpacity
              style={readerStyles.loadMoreButton}
              accessibilityRole="button"
              onPress={() => void loadMore()}
            >
              <Text style={readerStyles.loadMoreText}>
                {pageError ? "Try Again" : "Load More Ahadith"}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={readerStyles.footerText}>End of Kitab</Text>
        )}
      </View>
    );
  };

  // ========================================
  // BACK TO KITABAIN
  // ========================================

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();

      return;
    }

    router.replace("/hadith");
  };

  // ========================================
  // SCREEN CONTENT
  // ========================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={readerStyles.readerContent}>
          {/* COMPACT READER NAVIGATION */}

          <View style={readerStyles.readerToolbar}>
            <TouchableOpacity
              style={readerStyles.backButton}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Back to Kitabain"
              onPress={handleBack}
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={21}
                color={COLORS.primary}
              />

              <Text style={readerStyles.backText}>Back</Text>
            </TouchableOpacity>

            {!loading && !error && (
              <Text style={styles.countText}>{hadiths.length} Loaded</Text>
            )}
          </View>

          {/* BOOKMARK LOADING ERROR */}

          {bookmarkError !== "" && (
            <View style={readerStyles.notice} accessibilityLiveRegion="polite">
              <Text style={readerStyles.noticeText}>{bookmarkError}</Text>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Retry loading Hadith bookmarks"
                onPress={reloadBookmarks}
              >
                <MaterialCommunityIcons
                  name="refresh"
                  size={20}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </View>
          )}

          {/* ACTION FEEDBACK */}

          {notice !== "" && (
            <View style={readerStyles.notice} accessibilityLiveRegion="polite">
              <Text style={readerStyles.noticeText}>{notice}</Text>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close message"
                onPress={() => setNotice("")}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={20}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </View>
          )}

          {/* HADITH LIST */}

          {loading ? (
            <View style={styles.statusContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />

              <Text style={styles.statusText}>Loading Ahadith...</Text>
            </View>
          ) : error ? (
            <View style={styles.statusContainer}>
              <Text style={styles.statusText}>{error}</Text>

              <TouchableOpacity
                style={styles.retryButton}
                accessibilityRole="button"
                onPress={retryLoading}
              >
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <FlatList
                style={styles.list}
                data={hadiths}
                extraData={{
                  language,
                  bookmarkIds,
                }}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => renderHadith(item)}
                initialNumToRender={5}
                maxToRenderPerBatch={5}
                windowSize={7}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                onEndReachedThreshold={0.4}
                onEndReached={() => {
                  if (!pageError) {
                    void loadMore();
                  }
                }}
                ListFooterComponent={renderListFooter() ?? undefined}
                ListEmptyComponent={
                  <Text style={styles.statusText}>No Ahadith available.</Text>
                }
              />
            </>
          )}
        </View>

        {/* HADITH OPTIONS MODAL */}

        <Modal
          visible={selectedHadith !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedHadith(null)}
        >
          <View style={readerStyles.modalOverlay}>
            <View style={readerStyles.modalCard}>
              <Text style={readerStyles.modalTitle}>Hadith Options</Text>

              <Text style={readerStyles.modalReference}>
                {bookName}
                {" · Hadith No. "}
                {selectedHadith?.hadithNumber ?? "—"}
              </Text>

              {/* COPY URDU */}

              <TouchableOpacity
                style={readerStyles.optionButton}
                accessibilityRole="button"
                onPress={() => copyFromOptions("urdu")}
              >
                <MaterialCommunityIcons
                  name="content-copy"
                  size={21}
                  color={COLORS.primary}
                />

                <Text style={readerStyles.optionText}>Copy Urdu</Text>
              </TouchableOpacity>

              {/* COPY ARABIC */}

              <TouchableOpacity
                style={readerStyles.optionButton}
                accessibilityRole="button"
                onPress={() => copyFromOptions("arabic")}
              >
                <MaterialCommunityIcons
                  name="content-copy"
                  size={21}
                  color={COLORS.primary}
                />

                <Text style={readerStyles.optionText}>Copy Arabic</Text>
              </TouchableOpacity>

              {/* COPY BOTH */}

              <TouchableOpacity
                style={readerStyles.optionButton}
                accessibilityRole="button"
                onPress={() => copyFromOptions("both")}
              >
                <MaterialCommunityIcons
                  name="content-copy"
                  size={21}
                  color={COLORS.primary}
                />

                <Text style={readerStyles.optionText}>
                  Copy Arabic and Urdu
                </Text>
              </TouchableOpacity>

              {/* CLOSE OPTIONS */}

              <TouchableOpacity
                style={readerStyles.closeButton}
                accessibilityRole="button"
                onPress={() => setSelectedHadith(null)}
              >
                <Text style={readerStyles.closeText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}
