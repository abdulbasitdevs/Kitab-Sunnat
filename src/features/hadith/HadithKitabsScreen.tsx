import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import SearchBar from "../../components/SearchBar";

import { BrandColors as COLORS } from "../../constants/theme";

import {
  getBookmarkedHadiths,
  getHadithCollections,
  getHadithKitabs,
  getHadithsByNumber,
  type HadithCollection,
  type HadithKitab,
  type HadithRecord,
} from "../../database/repositories/hadithRepository";

import HadithCard from "./components/HadithCard";

import {
  isHadithBookmarked,
  toggleHadithBookmark,
} from "./hadithBookmarksStorage";

import { useHadithBookmarks } from "./useHadithBookmarks";

import { readerStyles } from "./HadithReaderScreen.styles";
import { styles } from "./HadithScreen.styles";

// ==========================================
// CONFIGURATION
// ==========================================

const BOOKMARK_PAGE_SIZE = 20;

// ==========================================
// TYPES
// ==========================================

type KitabLanguage = "urdu" | "arabic";

type HadithKitabsScreenProps = {
  editionId: string;
  collectionName: string;
};

type HadithListProps = {
  editionId: string;
  language: KitabLanguage;
  bookmarkIds: readonly string[];
  searchNumber?: string;
};

type HadithPageState = {
  editionId: string;
  bookmarkIds: readonly string[];
  searchNumber?: string;
  page: number;
  retry: number;
  collection: HadithCollection | null;
  records: HadithRecord[];
  error: string;
};

type CopyMode = "urdu" | "arabic" | "both";

// ==========================================
// LANGUAGE OPTIONS
// ==========================================

const LANGUAGES: readonly {
  id: KitabLanguage;
  label: string;
}[] = [
  {
    id: "urdu",
    label: "Urdu",
  },
  {
    id: "arabic",
    label: "Arabic",
  },
];

// ==========================================
// COLLECTION HEADER INFORMATION
// ==========================================

const COLLECTION_HEADER_INFO = [
  {
    id: "sahih_bukhari",
    bookArabic: "صحيح البخاري",
    authorArabic: "محمد بن إسماعيل البخاري",
    lifespan: "194–256",
  },
  {
    id: "sahih_muslim",
    bookArabic: "صحيح مسلم",
    authorArabic: "مسلم بن الحجاج",
    lifespan: "204–261",
  },
  {
    id: "sunan_abu_dawood",
    bookArabic: "سنن أبي داود",
    authorArabic: "سليمان بن الأشعث",
    lifespan: "202–275",
  },
  {
    id: "jami_tirmidhi",
    bookArabic: "جامع الترمذي",
    authorArabic: "محمد بن عيسى الترمذي",
    lifespan: "209–279",
  },
  {
    id: "sunan_nasai",
    bookArabic: "سنن النسائي",
    authorArabic: "أحمد بن شعيب النسائي",
    lifespan: "215–303",
  },
  {
    id: "sunan_ibn_majah",
    bookArabic: "سنن ابن ماجه",
    authorArabic: "محمد بن يزيد ابن ماجه",
    lifespan: "209–273",
  },
  {
    id: "muwatta_malik_yahya",
    bookArabic: "الموطأ برواية يحيى",
    authorArabic: "مالك بن أنس",
    lifespan: "93–179",
  },
] as const;

// ==========================================
// HADITH GRADING
// ==========================================

function getGradeLabel(
  collectionId: string,
  item: HadithRecord,
): string | undefined {
  // SAHIH BUKHARI

  if (collectionId === "muwatta_malik_yahya") {
    if (!item.grade) return undefined;

    return item.gradeBy
      ? item.gradeBy + " — " + item.grade
      : item.grade;
  }

  if (collectionId === "sahih_bukhari") {
    return "صحیح";
  }

  // SAHIH MUSLIM
  // Exclude Muqaddimah records 1–92.

  if (
    collectionId === "sahih_muslim" &&
    item.editionId === "sahih_muslim_iub"
  ) {
    const number = Number(item.hadithNumber);

    if (Number.isSafeInteger(number) && number >= 93 && number <= 7563) {
      return "صحیح";
    }
  }

  // SUNAN ABU DAWOOD AND SUNAN IBN MAJAH

  if (
    collectionId === "sunan_abu_dawood" ||
    collectionId === "sunan_ibn_majah" || collectionId === "sunan_nasai" || collectionId === "jami_tirmidhi"
  ) {
    if (!item.grade || !item.gradeBy) {
      return collectionId === "jami_tirmidhi" ? "زیرِ تحقیق" : "دستیاب نہیں";
    }

    return `${item.gradeBy}: ${item.grade}`;
  }

  return undefined;
}

// ==========================================
// NORMALIZE SEARCH
// ==========================================

function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ك/g, "ک")
    .replace(/ي/g, "ی")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, " ")
    .trim();
}

// ==========================================
// HADITH LIST
// BOOKMARKS AND EXACT NUMBER SEARCH
// ==========================================

function HadithList({
  editionId,
  language,
  bookmarkIds,
  searchNumber,
}: HadithListProps) {
  const isSearch = searchNumber !== undefined;

  const [requestedPage, setRequestedPage] = useState(0);

  const [retry, setRetry] = useState(0);

  const [pageState, setPageState] = useState<HadithPageState | null>(null);

  const [notice, setNotice] = useState("");

  const [selectedHadith, setSelectedHadith] = useState<HadithRecord | null>(
    null,
  );

  const bookmarkRequests = useRef(new Set<string>());

  // ========================================
  // PAGINATION
  // ========================================

  const totalPages = isSearch
    ? 1
    : Math.max(1, Math.ceil(bookmarkIds.length / BOOKMARK_PAGE_SIZE));

  const page = Math.min(requestedPage, totalPages - 1);

  const offset = page * BOOKMARK_PAGE_SIZE;

  // ========================================
  // LOAD HADITH RECORDS
  // ========================================

  useEffect(() => {
    let active = true;

    async function loadHadiths() {
      try {
        const [collections, records] = await Promise.all([
          getHadithCollections(),

          searchNumber !== undefined
            ? getHadithsByNumber(editionId, searchNumber)
            : getBookmarkedHadiths(
                editionId,
                bookmarkIds,
                BOOKMARK_PAGE_SIZE,
                page * BOOKMARK_PAGE_SIZE,
              ),
        ]);

        if (!active) return;

        const collection = collections.find(
          (item) => item.editionId === editionId,
        );

        if (!collection) {
          throw new Error("Hadith collection not found.");
        }

        setPageState({
          editionId,
          bookmarkIds,
          searchNumber,
          page,
          retry,
          collection,
          records,
          error: "",
        });
      } catch (cause) {
        if (!active) return;

        console.error("Hadith loading failed:", cause);

        setPageState({
          editionId,
          bookmarkIds,
          searchNumber,
          page,
          retry,
          collection: null,
          records: [],
          error: searchNumber
            ? "Unable to search Hadith."
            : "Unable to load saved Ahadith.",
        });
      }
    }

    void loadHadiths();

    return () => {
      active = false;
    };
  }, [editionId, bookmarkIds, page, retry, searchNumber]);

  const currentPageState =
    pageState !== null &&
    pageState.editionId === editionId &&
    pageState.bookmarkIds === bookmarkIds &&
    pageState.searchNumber === searchNumber &&
    pageState.page === page &&
    pageState.retry === retry
      ? pageState
      : null;

  // ========================================
  // SILENT BOOKMARK TOGGLE
  // ========================================

  const handleBookmark = async (hadithId: string) => {
    if (bookmarkRequests.current.has(hadithId)) {
      return;
    }

    bookmarkRequests.current.add(hadithId);

    try {
      if (isSearch) {
        await toggleHadithBookmark(hadithId);
      } else {
        const exists = await isHadithBookmarked(hadithId);

        if (exists) {
          await toggleHadithBookmark(hadithId);
        }
      }
    } catch (cause) {
      console.error("Hadith bookmark update failed:", cause);

      setNotice("Unable to update Hadith bookmark.");
    } finally {
      bookmarkRequests.current.delete(hadithId);
    }
  };

  // ========================================
  // COPY TEXT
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
  // LOADING
  // ========================================

  if (currentPageState === null) {
    return (
      <View style={styles.statusContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />

        <Text style={styles.statusText}>
          {isSearch ? "Searching Hadith..." : "Loading saved Ahadith..."}
        </Text>
      </View>
    );
  }

  // ========================================
  // ERROR
  // ========================================

  if (currentPageState.error || !currentPageState.collection) {
    return (
      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>
          {currentPageState.error || "Unable to load Hadith collection."}
        </Text>

        <TouchableOpacity
          style={styles.retryButton}
          accessibilityRole="button"
          onPress={() => setRetry((previous) => previous + 1)}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ========================================
  // COLLECTION DISPLAY NAMES
  // ========================================

  const collection = currentPageState.collection;

  const bookName =
    collection.id === "sahih_bukhari"
      ? "Sahih Bukhari"
      : collection.id === "sahih_muslim"
        ? "Sahih Muslim"
        : collection.nameEnglish;

  const bookNameUrdu = collection.nameUrdu || bookName;

  // ========================================
  // COPY FROM OPTIONS MENU
  // ========================================

  const copyFromOptions = (mode: CopyMode) => {
    if (!selectedHadith) return;

    const gradeLabel = getGradeLabel(collection.id, selectedHadith);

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
  // HADITH CARD
  // ========================================

  const renderHadith = (item: HadithRecord) => (
    <HadithCard
      hadith={item}
      bookName={bookName}
      bookNameUrdu={bookNameUrdu}
      language={language}
      gradeLabel={getGradeLabel(collection.id, item)}
      isBookmarked={bookmarkIds.includes(item.id)}
      onBookmarkPress={() => void handleBookmark(item.id)}
      onCopyPress={(value) => void copyText(value)}
      onOptionsPress={() => setSelectedHadith(item)}
    />
  );

  // ========================================
  // COPY OPTIONS
  // ========================================

  const copyOptions: {
    mode: CopyMode;
    label: string;
  }[] = [
    {
      mode: "urdu",
      label: "Copy Urdu",
    },
    {
      mode: "arabic",
      label: "Copy Arabic",
    },
    {
      mode: "both",
      label: "Copy Arabic and Urdu",
    },
  ];

  return (
    <View style={bookmarkStyles.container}>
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

      {/* HADITH CARDS */}

      <FlatList
        key={`${editionId}:${page}:${searchNumber ?? "saved"}`}
        style={styles.list}
        data={currentPageState.records}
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
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.statusText}>
            {isSearch
              ? "No matching Hadith found."
              : "No saved Ahadith available."}
          </Text>
        }
      />

      {/* BOOKMARK PAGINATION */}

      {!isSearch && totalPages > 1 && (
        <View style={bookmarkStyles.pagination}>
          <TouchableOpacity
            style={[
              bookmarkStyles.pageButton,
              page === 0 && bookmarkStyles.disabledPageButton,
            ]}
            disabled={page === 0}
            accessibilityRole="button"
            accessibilityLabel="Previous bookmark page"
            onPress={() => setRequestedPage(Math.max(0, page - 1))}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={20}
              color={COLORS.primary}
            />

            <Text style={bookmarkStyles.pageButtonText}>Previous</Text>
          </TouchableOpacity>

          <View style={bookmarkStyles.pageInfo}>
            <Text style={bookmarkStyles.pageText}>
              {page + 1} / {totalPages}
            </Text>

            <Text style={bookmarkStyles.pageRange}>
              {offset + 1}–
              {Math.min(offset + BOOKMARK_PAGE_SIZE, bookmarkIds.length)}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              bookmarkStyles.pageButton,
              page >= totalPages - 1 && bookmarkStyles.disabledPageButton,
            ]}
            disabled={page >= totalPages - 1}
            accessibilityRole="button"
            accessibilityLabel="Next bookmark page"
            onPress={() => setRequestedPage(Math.min(totalPages - 1, page + 1))}
          >
            <Text style={bookmarkStyles.pageButtonText}>Next</Text>

            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={COLORS.primary}
            />
          </TouchableOpacity>
        </View>
      )}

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

            {copyOptions.map((option) => (
              <TouchableOpacity
                key={option.mode}
                style={readerStyles.optionButton}
                accessibilityRole="button"
                onPress={() => copyFromOptions(option.mode)}
              >
                <MaterialCommunityIcons
                  name="content-copy"
                  size={21}
                  color={COLORS.primary}
                />

                <Text style={readerStyles.optionText}>{option.label}</Text>
              </TouchableOpacity>
            ))}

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
  );
}

// ==========================================
// MAIN KITABS SCREEN
// ==========================================

export default function HadithKitabsScreen({
  editionId,
  collectionName,
}: HadithKitabsScreenProps) {
  const router = useRouter();

  // ========================================
  // LANGUAGE AND TAB STATE
  // ========================================

  const [language, setLanguage] = useState<KitabLanguage>("urdu");

  const [showBookmarks, setShowBookmarks] = useState(false);

  const [search, setSearch] = useState("");

  // ========================================
  // KITABS STATE
  // ========================================

  const [kitabs, setKitabs] = useState<HadithKitab[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  // ========================================
  // COLLECTION BOOKMARKS
  // ========================================

  const {
    bookmarkIds,
    bookmarkCount,
    hasBookmarks,
    bookmarksLoading,
    bookmarkError,
    reloadBookmarks,
  } = useHadithBookmarks(editionId);

  // ========================================
  // COLLECTION HEADER
  // ========================================

  const headerInfo = COLLECTION_HEADER_INFO.find(
    (item) => editionId === item.id || editionId.startsWith(`${item.id}_`),
  );

  // ========================================
  // BACK NAVIGATION
  // ========================================

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/hadith");
    }
  };

  // ========================================
  // LOAD KITABAIN
  // ========================================

  useEffect(() => {
    let active = true;

    getHadithKitabs(editionId)
      .then((items) => {
        if (!active) return;

        setKitabs(items);
        setError("");
        setLoading(false);
      })
      .catch((cause) => {
        if (!active) return;

        console.error("Hadith Kitabain loading failed:", cause);

        setError("Unable to load Kitabain.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [editionId, retry]);

  // ========================================
  // RETRY
  // ========================================

  const retryLoading = () => {
    setError("");
    setLoading(true);
    setRetry((previous) => previous + 1);
  };

  // ========================================
  // TOTAL AHADITH
  // ========================================

  const totalHadiths = kitabs.reduce(
    (total, kitab) => total + kitab.hadithCount,
    0,
  );

  // ========================================
  // SEARCH MODE
  // ========================================

  const normalizedQuery = normalizeSearch(search);

  const isHadithSearch = normalizedQuery.startsWith("#");

  const numberMatch = /^#\s*(\d+)$/.exec(normalizedQuery);

  const hadithNumber =
    numberMatch &&
    Number.isSafeInteger(Number(numberMatch[1])) &&
    Number(numberMatch[1]) > 0
      ? String(Number(numberMatch[1]))
      : undefined;

  // ========================================
  // FILTER KITABAIN
  // ========================================

  const filteredKitabs = kitabs.filter((kitab) => {
    if (!normalizedQuery) {
      return true;
    }

    if (isHadithSearch) {
      return false;
    }

    const kitabNumber = normalizeSearch(kitab.kitabNumber ?? "");

    if (/^\d+$/.test(normalizedQuery)) {
      return kitabNumber === normalizedQuery;
    }

    return [
      kitabNumber,
      normalizeSearch(kitab.kitabUrdu),
      normalizeSearch(kitab.kitabArabic),
    ].some((value) => value.includes(normalizedQuery));
  });

  // ========================================
  // KITAB ROW
  // ========================================

  const renderKitab = (item: HadithKitab) => (
    <TouchableOpacity
      style={styles.kitabCard}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={
        language === "urdu" ? item.kitabUrdu : item.kitabArabic
      }
      onPress={() =>
        router.push({
          pathname: "/hadith-reader",
          params: {
            editionId,
            kitabId: item.id,
            language,
          },
        })
      }
    >
      <View style={styles.numberBox}>
        <Text style={styles.numberText}>{item.kitabNumber ?? "—"}</Text>
      </View>

      <Text style={styles.kitabHadithCount} numberOfLines={1}>
        {item.hadithCount} Ahadith
      </Text>

      <Text style={language === "urdu" ? styles.kitabUrdu : styles.kitabArabic}>
        {language === "urdu" ? item.kitabUrdu : item.kitabArabic}
      </Text>
    </TouchableOpacity>
  );

  const bookmarkIconColor = showBookmarks
    ? hasBookmarks
      ? COLORS.lightGold
      : COLORS.white
    : COLORS.primary;

  // ========================================
  // SCREEN
  // ========================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          {/* GOLDEN ISLAMIC DIVIDER */}

          <View style={headerStyles.ornamentRow}>
            <View style={headerStyles.ornamentLine} />

            <View style={headerStyles.ornamentDiamond} />

            <View style={headerStyles.islamicStar}>
              <View style={headerStyles.starSquare} />
              <View style={headerStyles.starRotatedSquare} />
              <View style={headerStyles.starInnerDiamond} />
              <View style={headerStyles.starCenter} />
            </View>

            <View style={headerStyles.ornamentDiamond} />

            <View style={headerStyles.ornamentLine} />
          </View>
          {/* COLLECTION HEADER */}

          <View style={headerStyles.identityRow}>
            <TouchableOpacity
              style={headerStyles.backButton}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={handleBack}
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={24}
                color={COLORS.lightGold}
              />
            </TouchableOpacity>

            <View style={headerStyles.authorContainer}>
              {headerInfo ? (
                <Text
                  style={headerStyles.authorText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {headerInfo.authorArabic}
                  {" ("}
                  {"\u2066"}
                  {headerInfo.lifespan}
                  {"\u2069"}
                  {" هـ)"}
                </Text>
              ) : null}
            </View>

            <Text
              style={headerStyles.bookTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {headerInfo?.bookArabic ?? collectionName}
            </Text>
          </View>

          {/* SEARCH BAR */}

          {!showBookmarks && (
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search Kitab or Hadith #123..."
            />
          )}
        </View>

        <View style={styles.content}>
          {/* LANGUAGE AND BOOKMARK TABS */}

          <View style={styles.languageTabs}>
            {LANGUAGES.map((item) => {
              const selected = !showBookmarks && language === item.id;

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.languageTab,
                    selected && styles.activeLanguageTab,
                  ]}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setLanguage(item.id);
                    setShowBookmarks(false);
                  }}
                >
                  <Text
                    style={[
                      styles.languageText,
                      selected && styles.activeLanguageText,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* BOOKMARKS TAB */}

            <TouchableOpacity
              style={[
                styles.languageTab,
                showBookmarks && styles.activeLanguageTab,
              ]}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={
                bookmarksLoading
                  ? "Bookmarks loading"
                  : bookmarkError
                    ? "Bookmarks unavailable"
                    : `Bookmarks, ${bookmarkCount} saved Ahadith`
              }
              accessibilityState={{
                selected: showBookmarks,
                busy: bookmarksLoading,
              }}
              onPress={() => setShowBookmarks(true)}
            >
              <Text
                style={[
                  styles.languageText,
                  styles.bookmarkTabText,
                  showBookmarks && styles.activeLanguageText,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                Bookmarks
              </Text>

              <MaterialCommunityIcons
                name={hasBookmarks ? "bookmark" : "bookmark-outline"}
                size={18}
                color={bookmarkIconColor}
                style={styles.bookmarkTabIcon}
              />
            </TouchableOpacity>
          </View>

          {/* BOOKMARK CONTENT */}

          {showBookmarks ? (
            <>
              <View style={[styles.listHeader, styles.kitabsCompactListHeader]}>
                <Text style={styles.sectionTitle}>Saved Ahadith</Text>

                {bookmarkIds !== null && (
                  <Text style={styles.countText}>
                    {bookmarkCount.toLocaleString("en-US")} Bookmarks
                  </Text>
                )}
              </View>

              {bookmarksLoading ? (
                <View style={styles.statusContainer}>
                  <ActivityIndicator size="large" color={COLORS.primary} />

                  <Text style={styles.statusText}>Loading bookmarks...</Text>
                </View>
              ) : bookmarkError ? (
                <View style={styles.statusContainer}>
                  <Text style={styles.statusText}>{bookmarkError}</Text>

                  <TouchableOpacity
                    style={styles.retryButton}
                    accessibilityRole="button"
                    onPress={reloadBookmarks}
                  >
                    <Text style={styles.retryText}>Try Again</Text>
                  </TouchableOpacity>
                </View>
              ) : bookmarkIds === null || bookmarkIds.length === 0 ? (
                <View style={styles.statusContainer}>
                  <View style={bookmarkStyles.emptyIcon}>
                    <MaterialCommunityIcons
                      name="bookmark-outline"
                      size={36}
                      color={COLORS.primary}
                    />
                  </View>

                  <Text style={bookmarkStyles.emptyTitle}>
                    No saved Ahadith
                  </Text>

                  <Text style={styles.statusText}>
                    Your bookmarked Ahadith will appear here.
                  </Text>
                </View>
              ) : (
                <HadithList
                  key={editionId}
                  editionId={editionId}
                  language={language}
                  bookmarkIds={bookmarkIds}
                />
              )}
            </>
          ) : loading ? (
            <View style={styles.statusContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />

              <Text style={styles.statusText}>Loading Kitabain...</Text>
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
          ) : isHadithSearch ? (
            <>
              {/* EXACT HADITH NUMBER SEARCH */}

              <View style={[styles.listHeader, styles.kitabsCompactListHeader]}>
                <Text style={styles.sectionTitle}>Hadith Search</Text>

                {hadithNumber && (
                  <Text style={styles.countText}>
                    Hadith No. {hadithNumber}
                  </Text>
                )}
              </View>

              {!hadithNumber ? (
                <View style={styles.statusContainer}>
                  <Text style={styles.statusText}>
                    Enter a Hadith number, for example #964
                  </Text>
                </View>
              ) : bookmarkError ? (
                <View style={styles.statusContainer}>
                  <Text style={styles.statusText}>{bookmarkError}</Text>

                  <TouchableOpacity
                    style={styles.retryButton}
                    accessibilityRole="button"
                    onPress={reloadBookmarks}
                  >
                    <Text style={styles.retryText}>Try Again</Text>
                  </TouchableOpacity>
                </View>
              ) : bookmarksLoading || bookmarkIds === null ? (
                <View style={styles.statusContainer}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
              ) : (
                <HadithList
                  key={`${editionId}:${hadithNumber}`}
                  editionId={editionId}
                  language={language}
                  bookmarkIds={bookmarkIds}
                  searchNumber={hadithNumber}
                />
              )}
            </>
          ) : (
            <>
              {/* EXISTING KITABS LIST */}

              <View style={[styles.listHeader, styles.kitabsCompactListHeader]}>
                <Text style={styles.sectionTitle}>All Kitabain</Text>

                <Text style={styles.totalCollectionHadiths} numberOfLines={1}>
                  Total: {totalHadiths.toLocaleString("en-US")} Ahadith
                </Text>

                <Text style={styles.countText}>
                  {filteredKitabs.length} Kitabain
                </Text>
              </View>

              <FlatList
                style={styles.list}
                data={filteredKitabs}
                keyExtractor={(item) => item.id}
                extraData={language}
                renderItem={({ item }) => renderKitab(item)}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                  <Text style={styles.statusText}>
                    {normalizedQuery
                      ? "No matching Kitab found."
                      : "No Kitabain available."}
                  </Text>
                }
              />
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

// ==========================================
// HEADER STYLES
// ==========================================

const headerStyles = StyleSheet.create({
  // GOLDEN ISLAMIC DIVIDER

  ornamentRow: {
    height: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    paddingHorizontal: 2,
    backgroundColor: COLORS.primary,
  },

  ornamentLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#D8B96A",
    opacity: 0.85,
  },

  ornamentDiamond: {
    width: 5,
    height: 5,
    backgroundColor: "#D8B96A",
    transform: [{ rotate: "45deg" }],
  },

  islamicStar: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },

  starSquare: {
    position: "absolute",
    width: 17,
    height: 17,
    borderWidth: 1.3,
    borderColor: "#E9D39B",
  },

  starRotatedSquare: {
    position: "absolute",
    width: 17,
    height: 17,
    borderWidth: 1.3,
    borderColor: "#E9D39B",
    transform: [{ rotate: "45deg" }],
  },

  starInnerDiamond: {
    position: "absolute",
    width: 10,
    height: 10,
    borderWidth: 1,
    borderColor: "#E9D39B",
    transform: [{ rotate: "45deg" }],
  },

  starCenter: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#E9D39B",
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
    gap: 8,
    backgroundColor: COLORS.primary,
  },

  backButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: "center",
    alignItems: "flex-start",
  },

  authorContainer: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
  },

  authorText: {
    fontSize: 12,
    lineHeight: 22,
    fontWeight: "400",
    color: COLORS.white,
    textAlign: "center",
    writingDirection: "rtl",
  },

  bookTitle: {
    maxWidth: "35%",
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 24,
    fontWeight: "700",
    color: COLORS.lightGold,
    textAlign: "right",
    writingDirection: "rtl",
  },
});

// ==========================================
// BOOKMARK STYLES
// ==========================================

const bookmarkStyles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
  },

  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
    textAlign: "center",
  },

  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingTop: 8,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  pageButton: {
    flex: 1,
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: COLORS.lightGreen,
  },

  disabledPageButton: {
    opacity: 0.4,
  },

  pageButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.primary,
  },

  pageInfo: {
    minWidth: 68,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },

  pageText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },

  pageRange: {
    fontSize: 10,
    color: COLORS.muted,
  },
});
