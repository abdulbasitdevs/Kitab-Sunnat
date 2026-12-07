import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";

import parahData from "../../data/quran/parahs.json";

import {
  createTranslationMap,
  getAllSurahs,
  getAyah,
  getAyahsByJuz,
  getAyahsBySurah,
  getJuzById,
  getSurahById,
  getTranslationByAyahId,
  getTranslationsByRange,
  type QuranAyah,
  type QuranJuz,
  type QuranSurah,
} from "../../database/repositories/quranRepository";

import {
  getTafseerByAyah,
  type TafseerNote,
} from "../../database/repositories/tafseerRepository";

import AyahCard, { type AyahOptionsMode } from "./components/AyahCard";

import AyahOptionsModal, {
  type AyahShareAction,
} from "./components/AyahOptionsModal";

import BismillahCard from "./components/BismillahCard";

import ReaderAppearanceModal from "./components/ReaderAppearanceModal";

import { useQuranSession } from "./QuranSessionContext";

import {
  DEFAULT_ENGLISH_TRANSLATION_ID,
  DEFAULT_TRANSLATION_ID,
  type TranslationLanguage,
} from "./readerSources";

import {
  DEFAULT_READER_APPEARANCE,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "./readerAppearance";

import {
  copyAyah,
  openFacebook,
  prepareAyahForFacebook,
  shareAyah,
  shareAyahOnWhatsApp,
  type AyahSharingContent,
} from "./ayahSharing";

import { getQuranReaderStyles } from "./QuranReaderScreen.styles";

// ==========================================
// READER TYPES
// ==========================================

type ReaderContent = {
  surah: QuranSurah | null;
  juz: QuranJuz | null;
  ayahs: QuranAyah[];
  surahs: QuranSurah[];
  bismillah: QuranAyah;
};

type ReaderTranslationState = {
  content: ReaderContent;
  sourceId: string;
  language: TranslationLanguage;
  translations: Record<number, string>;
  bismillahTranslation: string | null;
  error: string;
};

type ReaderOptionsState = {
  ayah: QuranAyah;
  mode: AyahOptionsMode;
} | null;

type TafseerResult = {
  sourceId: string;
  notes: TafseerNote[];
  error: string;
};

// ==========================================
// USER FEEDBACK
// ==========================================

function showMessage(title: string, message: string): void {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.alert(`${title}\n\n${message}`);
    return;
  }

  Alert.alert(title, message);
}

// ==========================================
// OPENING BISMILLAH
// ==========================================

function hasOpeningBismillah(ayah: QuranAyah): boolean {
  return ayah.ayah_number === 1 && ayah.surah_id !== 1 && ayah.surah_id !== 9;
}

// Comparison only.
// Never rewrite original Quran text.

function normalizeOpeningWord(word: string): string {
  return word
    .normalize("NFC")
    .replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/\u0671/g, "\u0627");
}

function withoutOpeningBismillah(
  ayah: QuranAyah,
  bismillah: string,
): QuranAyah {
  if (!hasOpeningBismillah(ayah)) {
    return ayah;
  }

  const openingWords = bismillah.trim().split(/\s+/u);

  const text = ayah.text_arabic.trimStart();

  const prefix = text.match(/^(\S+\s+){4}/u)?.[0];

  if (openingWords.length !== 4 || !prefix) {
    return ayah;
  }

  const prefixWords = prefix.trim().split(/\s+/u);

  const matches = openingWords.every(
    (word, index) =>
      normalizeOpeningWord(word) === normalizeOpeningWord(prefixWords[index]),
  );

  if (!matches) return ayah;

  const remainingText = text.slice(prefix.length);

  if (!remainingText.trim()) {
    return ayah;
  }

  return {
    ...ayah,
    text_arabic: remainingText,
  };
}

// ==========================================
// QURAN READER
// ==========================================

export default function QuranReaderScreen() {
  const router = useRouter();

  const { surahId, juzId } = useLocalSearchParams<{
    surahId?: string;
    juzId?: string;
  }>();

  const isJuzMode = juzId !== undefined;

  const selectedId = Number(isJuzMode ? juzId : surahId);

  // ========================================
  // LOCAL READING APPEARANCE
  // ========================================

  // Appearance belongs only to the
  // currently opened Surah or Parah.
  //
  // No AsyncStorage.
  // No Quran session preference changes.

  const [appearance, setAppearance] = useState<ReaderAppearance>(
    DEFAULT_READER_APPEARANCE,
  );

  const [appearanceModalVisible, setAppearanceModalVisible] = useState(false);

  const colors = getReaderAppearanceColors(appearance);

  const styles = getQuranReaderStyles(appearance);

  // ========================================
  // QURAN CONTENT STATE
  // ========================================

  const [content, setContent] = useState<ReaderContent | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retryCount, setRetryCount] = useState(0);

  // ========================================
  // SHARED QURAN SESSION
  // ========================================

  const {
    translationLanguage,
    translationId,
    translationSources,

    urduTranslationSources,
    englishTranslationSources,

    sourcesLoading,
    sourcesError,
    reloadSources,

    tafseerId,
    tafseerSources,
    tafseerVisible,

    setTranslation,
    setTafseer,

    resetTranslation,
    resetTafseer,
  } = useQuranSession();

  // ========================================
  // TRANSLATION STATE
  // ========================================

  const [translationState, setTranslationState] =
    useState<ReaderTranslationState | null>(null);

  const translationAvailable = translationSources.some(
    (source) => source.id === translationId && source.available,
  );

  // ========================================
  // TAFSEER STATE AND CACHE
  // ========================================

  const [expandedTafseers, setExpandedTafseers] = useState<
    Record<number, boolean>
  >({});

  const [tafseerResults, setTafseerResults] = useState<
    Record<number, TafseerResult>
  >({});

  const [tafseerRetryCount, setTafseerRetryCount] = useState(0);

  const tafseerCache = useRef<Map<string, Promise<TafseerNote[]>>>(new Map());

  const tafseerAvailable = tafseerSources.some(
    (source) => source.id === tafseerId && source.available,
  );

  // ========================================
  // AYAH OPTIONS MODAL STATE
  // ========================================

  const [optionsState, setOptionsState] = useState<ReaderOptionsState>(null);

  const sharingInProgress = useRef(false);

  // ========================================
  // RESET APPEARANCE WHEN LEAVING READER
  // ========================================

  useFocusEffect(
    useCallback(() => {
      // Every new reading visit starts
      // with the default Light appearance.

      setAppearance(DEFAULT_READER_APPEARANCE);

      setAppearanceModalVisible(false);

      return () => {
        setAppearance(DEFAULT_READER_APPEARANCE);

        setAppearanceModalVisible(false);

        setOptionsState(null);
      };
    }, []),
  );

  // ========================================
  // RESET WHEN CHANGING SURAH OR PARAH
  // ========================================

  useEffect(() => {
    setExpandedTafseers({});

    setOptionsState(null);

    setAppearance(DEFAULT_READER_APPEARANCE);

    setAppearanceModalVisible(false);
  }, [surahId, juzId]);

  // ========================================
  // CLEAR TAFSEER CACHE
  // ========================================

  useEffect(() => {
    tafseerCache.current.clear();

    setTafseerResults({});
  }, [tafseerId, content]);

  // ========================================
  // HIDE EXPANDED TAFSEERS
  // ========================================

  useEffect(() => {
    if (!tafseerVisible) {
      setExpandedTafseers({});
    }
  }, [tafseerVisible]);

  // ========================================
  // LOAD EXPANDED TAFSEERS
  // ========================================

  useEffect(() => {
    if (!content || !tafseerAvailable || !tafseerVisible) {
      return;
    }

    let isActive = true;

    const cache = tafseerCache.current;

    const expandedAyahIds = content.ayahs
      .filter((ayah) => expandedTafseers[ayah.id])
      .map((ayah) => ayah.id);

    function getCachedTafseer(ayahId: number): Promise<TafseerNote[]> {
      const cacheKey = `${tafseerId}:${ayahId}`;

      const cachedRequest = cache.get(cacheKey);

      if (cachedRequest) {
        return cachedRequest;
      }

      const request = getTafseerByAyah(ayahId, tafseerId);

      cache.set(cacheKey, request);

      void request.catch(() => {
        if (cache.get(cacheKey) === request) {
          cache.delete(cacheKey);
        }
      });

      return request;
    }

    async function loadExpandedTafseers() {
      await Promise.all(
        expandedAyahIds.map(async (ayahId) => {
          try {
            const notes = await getCachedTafseer(ayahId);

            if (!isActive) return;

            setTafseerResults((previous) => {
              const existing = previous[ayahId];

              if (
                existing?.sourceId === tafseerId &&
                existing.notes === notes &&
                !existing.error
              ) {
                return previous;
              }

              return {
                ...previous,

                [ayahId]: {
                  sourceId: tafseerId,

                  notes,

                  error: "",
                },
              };
            });
          } catch (error) {
            if (__DEV__) {
              console.error("Tafseer loading failed:", {
                ayahId,
                tafseerId,
                error,
              });
            }

            if (!isActive) return;

            setTafseerResults((previous) => ({
              ...previous,

              [ayahId]: {
                sourceId: tafseerId,

                notes: [],

                error:
                  error instanceof Error
                    ? error.message
                    : "Unable to load Tafseer.",
              },
            }));
          }
        }),
      );
    }

    void loadExpandedTafseers();

    return () => {
      isActive = false;
    };
  }, [
    content,
    tafseerId,
    tafseerAvailable,
    tafseerVisible,
    expandedTafseers,
    tafseerRetryCount,
  ]);

  // ========================================
  // LOAD QURAN CONTENT FROM SQLITE
  // ========================================

  useEffect(() => {
    let isActive = true;

    async function loadContent() {
      setLoading(true);
      setError("");
      setContent(null);

      try {
        if (
          (surahId !== undefined && juzId !== undefined) ||
          !Number.isInteger(selectedId) ||
          selectedId < 1 ||
          selectedId > (isJuzMode ? 30 : 114)
        ) {
          throw new Error(
            isJuzMode ? "Invalid Parah number." : "Invalid Surah number.",
          );
        }

        const bismillah = await getAyah(1, 1);

        if (!bismillah || !bismillah.text_arabic.trim()) {
          throw new Error("Bismillah could not be loaded.");
        }

        // PARAH MODE

        if (isJuzMode) {
          const [juz, ayahs, surahs] = await Promise.all([
            getJuzById(selectedId),

            getAyahsByJuz(selectedId),

            getAllSurahs(),
          ]);

          if (!juz) {
            throw new Error("Parah could not be found.");
          }

          if (ayahs.length !== juz.total_ayahs) {
            throw new Error("Parah content is incomplete.");
          }

          if (!isActive) return;

          setContent({
            surah: null,
            juz,
            ayahs,
            surahs,
            bismillah,
          });

          return;
        }

        // SURAH MODE

        const [surah, ayahs] = await Promise.all([
          getSurahById(selectedId),

          getAyahsBySurah(selectedId),
        ]);

        if (!surah) {
          throw new Error("Surah could not be found.");
        }

        if (ayahs.length !== surah.total_ayahs) {
          throw new Error("Surah content is incomplete.");
        }

        if (!isActive) return;

        setContent({
          surah,
          juz: null,
          ayahs,
          surahs: [surah],
          bismillah,
        });
      } catch (error) {
        if (!isActive) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load Quran content.",
        );
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    void loadContent();

    return () => {
      isActive = false;
    };
  }, [surahId, juzId, selectedId, isJuzMode, retryCount]);

  // ========================================
  // LOAD SELECTED TRANSLATION
  // ========================================

  useEffect(() => {
    let isActive = true;

    setTranslationState(null);

    if (!content || !translationAvailable) {
      return;
    }

    const currentContent = content;

    async function loadTranslations() {
      try {
        const first = currentContent.ayahs[0];

        const last = currentContent.ayahs[currentContent.ayahs.length - 1];

        if (!first || !last) {
          throw new Error("No Ayahs available for translation.");
        }

        const rows = await getTranslationsByRange(
          first.id,
          last.id,
          translationId,
        );

        const map = createTranslationMap(rows);

        if (
          rows.length !== currentContent.ayahs.length ||
          currentContent.ayahs.some((ayah) => !map[ayah.id]?.trim())
        ) {
          throw new Error("Selected translation is incomplete.");
        }

        // BISMILLAH TRANSLATION

        const bismillahAyahId = currentContent.bismillah.id;

        const needsBismillah = currentContent.ayahs.some(hasOpeningBismillah);

        let bismillahTranslation: string | null = map[bismillahAyahId] ?? null;

        let bismillahError = "";

        if (needsBismillah && !bismillahTranslation?.trim()) {
          try {
            const row = await getTranslationByAyahId(
              bismillahAyahId,
              translationId,
            );

            bismillahTranslation = row?.text_translation ?? null;

            if (!bismillahTranslation?.trim()) {
              bismillahError =
                "Bismillah translation is missing from the selected source.";
            }
          } catch {
            bismillahError = "Unable to load Bismillah translation.";
          }
        }

        if (isActive) {
          setTranslationState({
            content: currentContent,

            sourceId: translationId,

            language: translationLanguage,

            translations: map,

            bismillahTranslation,

            error: bismillahError,
          });
        }
      } catch (error) {
        if (isActive) {
          setTranslationState({
            content: currentContent,

            sourceId: translationId,

            language: translationLanguage,

            translations: {},

            bismillahTranslation: null,

            error:
              error instanceof Error
                ? error.message
                : "Unable to load translation.",
          });
        }
      }
    }

    void loadTranslations();

    return () => {
      isActive = false;
    };
  }, [content, translationId, translationLanguage, translationAvailable]);

  // Never show outdated translation.

  const currentTranslation =
    translationAvailable &&
    translationState?.content === content &&
    translationState?.sourceId === translationId &&
    translationState?.language === translationLanguage
      ? translationState
      : null;

  // ========================================
  // NAVIGATION
  // ========================================

  const handleBack = () => {
    setAppearance(DEFAULT_READER_APPEARANCE);

    setAppearanceModalVisible(false);

    setOptionsState(null);

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/quran");
    }
  };

  const handleRetry = () => {
    setRetryCount((previous) => previous + 1);
  };

  const getSurahName = (id: number) => {
    return (
      content?.surahs.find((surah) => surah.id === id)?.name_english ??
      `Surah ${id}`
    );
  };

  const parahName = parahData.find((parah) => parah.id === selectedId)?.name;

  // ========================================
  // GEAR ICON: READING APPEARANCE ONLY
  // ========================================

  const handleOpenSettings = () => {
    setOptionsState(null);

    setAppearanceModalVisible(true);
  };

  const handleCloseAppearance = () => {
    setAppearanceModalVisible(false);
  };

  const handleSelectAppearance = (selectedAppearance: ReaderAppearance) => {
    setAppearance(selectedAppearance);
  };

  // ========================================
  // OPEN SEPARATE AYAH POPUPS
  // ========================================

  const handleOpenAyahOptions = (ayah: QuranAyah, mode: AyahOptionsMode) => {
    setAppearanceModalVisible(false);

    setOptionsState({
      ayah,
      mode,
    });
  };

  const handleCloseOptions = () => {
    setOptionsState(null);
  };

  // ========================================
  // SELECT URDU OR ENGLISH TRANSLATION
  // ========================================

  const handleSelectTranslation = (sourceId: string) => {
    if (!optionsState) return;

    if (setTranslation(sourceId)) {
      handleCloseOptions();
    }
  };

  // ========================================
  // SELECT ENGLISH TRANSLATION
  // ========================================

  const handleSelectEnglish = () => {
    const englishSource = englishTranslationSources.find(
      (source) =>
        source.id === DEFAULT_ENGLISH_TRANSLATION_ID && source.available,
    );

    if (!englishSource) {
      showMessage(
        "Translation unavailable",

        "English translation is not available.",
      );

      return;
    }

    if (setTranslation(englishSource.id)) {
      handleCloseOptions();
    }
  };

  // ========================================
  // SELECT TAFSEER
  // ========================================

  const handleSelectTafseer = (sourceId: string) => {
    if (!optionsState) return;

    const success = setTafseer(sourceId);

    if (!success) return;

    setTafseerResults({});

    setTafseerRetryCount((previous) => previous + 1);

    setExpandedTafseers({
      [optionsState.ayah.id]: true,
    });

    handleCloseOptions();
  };

  // ========================================
  // RESET TRANSLATION ONLY
  // ========================================

  const handleResetTranslation = () => {
    if (resetTranslation()) {
      handleCloseOptions();
    }
  };

  // ========================================
  // RESET TAFSEER ONLY
  // ========================================

  const handleResetTafseer = () => {
    if (!resetTafseer()) return;

    setExpandedTafseers({});

    setTafseerResults({});

    handleCloseOptions();
  };

  // ========================================
  // LEGACY MODAL RESET COMPATIBILITY
  // ========================================

  // The old global options page is no
  // longer connected to the gear icon.
  //
  // Retain this callback for compatibility
  // with the existing AyahOptionsModal props.

  // ========================================
  // SHOW OR HIDE INDIVIDUAL TAFSEER
  // ========================================

  const handleToggleTafseer = (ayah: QuranAyah) => {
    if (!tafseerAvailable) return;

    if (!tafseerVisible) {
      const success = setTafseer(tafseerId);

      if (!success) return;
    }

    setExpandedTafseers((previous) => ({
      ...previous,

      [ayah.id]: !tafseerVisible || !previous[ayah.id],
    }));
  };

  // ========================================
  // RETRY INDIVIDUAL TAFSEER
  // ========================================

  const handleRetryTafseer = (ayahId: number) => {
    tafseerCache.current.delete(`${tafseerId}:${ayahId}`);

    setTafseerResults((previous) => {
      const next = {
        ...previous,
      };

      delete next[ayahId];

      return next;
    });

    setTafseerRetryCount((previous) => previous + 1);
  };

  // ========================================
  // SELECTED AYAH AND OPTIONS MODE
  // ========================================

  const selectedAyah = optionsState?.ayah ?? null;

  const selectedOptionsMode = optionsState?.mode;

  // ========================================
  // PREPARE AYAH FOR COPY AND SHARE
  // ========================================

  async function getAyahSharingContent(
    ayah: QuranAyah,
  ): Promise<AyahSharingContent> {
    const sourceId =
      translationLanguage === "ur" ? translationId : DEFAULT_TRANSLATION_ID;

    const source = urduTranslationSources.find(
      (item) => item.id === sourceId && item.available,
    );

    if (!source) {
      throw new Error("Urdu translation is unavailable.");
    }

    let urduTranslation =
      translationLanguage === "ur" && currentTranslation?.sourceId === sourceId
        ? currentTranslation.translations[ayah.id]
        : undefined;

    if (!urduTranslation?.trim()) {
      const translation = await getTranslationByAyahId(ayah.id, sourceId);

      urduTranslation = translation?.text_translation;
    }

    if (!urduTranslation?.trim()) {
      throw new Error("Urdu translation could not be loaded.");
    }

    if (!ayah.text_arabic.trim()) {
      throw new Error("Arabic Ayah text is unavailable.");
    }

    return {
      arabicText: ayah.text_arabic,

      urduTranslation,

      translatorName: source.name,

      surahName: getSurahName(ayah.surah_id),

      surahId: ayah.surah_id,

      ayahNumber: ayah.ayah_number,
    };
  }

  // ========================================
  // COPY AND SHARE ACTIONS
  // ========================================

  const handleAyahAction = async (action: AyahShareAction) => {
    if (!selectedAyah || sharingInProgress.current) {
      return;
    }

    sharingInProgress.current = true;

    const ayah = selectedAyah;

    try {
      const sharingContent = await getAyahSharingContent(ayah);

      // COPY

      if (action === "copy") {
        await copyAyah(sharingContent);

        handleCloseOptions();

        showMessage(
          "Copied",

          "Ayah and Urdu translation copied successfully.",
        );

        return;
      }

      // WHATSAPP

      if (action === "whatsapp") {
        await shareAyahOnWhatsApp(sharingContent);

        handleCloseOptions();

        return;
      }

      // FACEBOOK

      if (action === "facebook") {
        await prepareAyahForFacebook(sharingContent);

        handleCloseOptions();

        showMessage(
          "Ready to share",

          "Ayah and translation have been copied. Open Facebook and paste the text into your post.",
        );

        await openFacebook();

        return;
      }

      // NATIVE OR WEB SHARE MENU

      if (action === "share") {
        const result = await shareAyah(sharingContent);

        if (result === "copied") {
          handleCloseOptions();

          showMessage(
            "Copied",

            "Direct sharing is unavailable on this device. The Ayah and translation have been copied instead.",
          );
        } else if (result === "shared") {
          handleCloseOptions();
        }
      }
    } catch (error) {
      showMessage(
        "Unable to complete action",

        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      sharingInProgress.current = false;
    }
  };

  // ========================================
  // RENDER INDIVIDUAL AYAH
  // ========================================

  const renderAyah = ({ item, index }: { item: QuranAyah; index: number }) => {
    const isTafseerExpanded =
      tafseerAvailable && tafseerVisible && Boolean(expandedTafseers[item.id]);

    const storedTafseer = tafseerResults[item.id];

    const currentTafseer =
      storedTafseer?.sourceId === tafseerId ? storedTafseer : null;

    const currentSurah = content?.surahs.find(
      (surah) => surah.id === item.surah_id,
    );

    const previousAyah = content?.ayahs[index - 1];

    const showSurahDivider =
      isJuzMode && (index === 0 || previousAyah?.surah_id !== item.surah_id);

    const openingArabic = content?.bismillah.text_arabic;

    const showBismillah = Boolean(openingArabic) && hasOpeningBismillah(item);

    const displayAyah =
      openingArabic && showBismillah
        ? withoutOpeningBismillah(item, openingArabic)
        : item;

    return (
      <View>
        {/* SURAH DIVIDER */}

        {showSurahDivider && currentSurah && (
          <View style={styles.surahDivider}>
            <Text style={styles.surahDividerArabic}>
              {currentSurah.name_arabic}
            </Text>

            <Text style={styles.surahDividerEnglish}>
              {currentSurah.name_english}
            </Text>
          </View>
        )}

        {/* SEPARATE BISMILLAH */}

        {showBismillah && openingArabic ? (
          <BismillahCard
            appearance={appearance}
            arabicText={openingArabic}
            translation={currentTranslation?.bismillahTranslation ?? null}
            translationLanguage={translationLanguage === "en" ? "en" : "ur"}
          />
        ) : null}

        {/* AYAH CARD */}

        <AyahCard
          appearance={appearance}
          ayah={displayAyah}
          urduTranslation={
            translationLanguage === "ur"
              ? (currentTranslation?.translations[item.id] ?? null)
              : null
          }
          englishTranslation={
            translationLanguage === "en"
              ? (currentTranslation?.translations[item.id] ?? null)
              : null
          }
          tafseerNotes={currentTafseer?.notes ?? []}
          tafseerLoading={isTafseerExpanded && !currentTafseer}
          tafseerError={currentTafseer?.error ?? ""}
          tafseerVisible={isTafseerExpanded}
          tafseerAvailable={tafseerAvailable}
          onRetryTafseer={() => handleRetryTafseer(item.id)}
          onOpenOptions={(_ayah, mode) =>
            handleOpenAyahOptions(displayAyah, mode)
          }
          onToggleTafseer={() => handleToggleTafseer(item)}
        />
      </View>
    );
  };

  // ========================================
  // SURAH AND PARAH INFORMATION
  // ========================================

  const renderReaderHeader = () => {
    if (!content) return null;

    if (isJuzMode && content.juz) {
      const juz = content.juz;

      return (
        <View style={styles.surahInfoCard}>
          {parahName ? (
            <Text style={styles.surahArabic}>{parahName}</Text>
          ) : null}

          <Text style={styles.surahEnglish}>Parah {juz.id}</Text>

          <Text style={styles.surahMeaning}>Juz {juz.id}</Text>

          <Text style={styles.surahMeta}>{juz.total_ayahs} Ayahs</Text>

          <Text style={styles.parahRange}>
            {getSurahName(juz.start_surah_id)} {juz.start_ayah_number}
            {" — "}
            {getSurahName(juz.end_surah_id)} {juz.end_ayah_number}
          </Text>
        </View>
      );
    }

    if (!content.surah) {
      return null;
    }

    const surah = content.surah;

    return (
      <View style={styles.surahInfoCard}>
        <Text style={styles.surahArabic}>{surah.name_arabic}</Text>

        <Text style={styles.surahEnglish}>{surah.name_english}</Text>

        <Text style={styles.surahMeaning}>{surah.meaning_english}</Text>

        <Text style={styles.surahMeta}>
          {surah.revelation_type === "meccan" ? "Makki" : "Madani"}
          {" · "}
          {surah.total_ayahs} Ayahs
        </Text>
      </View>
    );
  };

  // ========================================
  // TRANSLATION STATUS
  // ========================================

  const renderListHeader = () => (
    <View>
      {renderReaderHeader()}

      {sourcesLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={colors.primary} />

          <Text style={styles.loadingText}>Loading translation sources...</Text>
        </View>
      ) : sourcesError ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>
            Unable to load translation sources.
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={reloadSources}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : translationAvailable && !currentTranslation ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={colors.primary} />

          <Text style={styles.loadingText}>
            Loading {translationLanguage === "ur" ? "Urdu" : "English"}{" "}
            translation...
          </Text>
        </View>
      ) : currentTranslation?.error ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{currentTranslation.error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRetry}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );

  // ========================================
  // QURAN SOURCES AND ATTRIBUTION
  // ========================================

  const renderSource = () => (
    <View style={styles.sourceContainer}>
      <TouchableOpacity
        onPress={() => router.push("/sources")}
        accessibilityRole="link"
        accessibilityLabel="View Quran sources and credits"
      >
        <Text style={styles.sourceLink}>
          Tanzil Project — Sources & Credits
        </Text>
      </TouchableOpacity>
    </View>
  );

  // ========================================
  // HEADER TITLES
  // ========================================

  const headerTitle = isJuzMode
    ? content?.juz
      ? `Parah ${content.juz.id}`
      : "Al Quran"
    : (content?.surah?.name_english ?? "Al Quran");

  const headerArabicTitle = isJuzMode
    ? content?.juz
      ? `پارہ ${content.juz.id}`
      : undefined
    : content?.surah?.name_arabic;

  // ========================================
  // SCREEN UI
  // ========================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* FIXED HEADER */}

        <View style={styles.header}>
          <AppHeader
            title={headerTitle}
            arabicTitle={headerArabicTitle}
            appearance={appearance}
            onBack={handleBack}
            onSettingsPress={handleOpenSettings}
          />
        </View>

        {/* LOADING STATE */}

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={colors.primary} />

            <Text style={styles.loadingText}>Loading Quran...</Text>
          </View>
        ) : error ? (
          /* ERROR STATE */

          <View style={styles.centerState}>
            <Text style={styles.errorTitle}>
              {isJuzMode ? "Unable to Load Parah" : "Unable to Load Surah"}
            </Text>

            <Text style={styles.errorText}>{error}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={handleRetry}
              accessibilityRole="button"
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* QURAN READING CONTENT */

          <FlatList
            key={`${isJuzMode ? "juz" : "surah"}-${selectedId}`}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            data={content?.ayahs ?? []}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderAyah}
            ListHeaderComponent={renderListHeader}
            extraData={{
              appearance,
              currentTranslation,
              expandedTafseers,
              tafseerResults,
              tafseerId,
              tafseerVisible,
              tafseerAvailable,
            }}
            ListFooterComponent={renderSource}
            showsVerticalScrollIndicator={false}
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={7}
          />
        )}

        {/* SEPARATE AYAH OPTIONS */}

        <AyahOptionsModal
          visible={optionsState !== null}
          appearance={appearance}
          scope="ayah"
          mode={selectedOptionsMode}
          ayahReference={
            selectedAyah
              ? `${selectedAyah.surah_id}:${selectedAyah.ayah_number}`
              : undefined
          }
          translations={urduTranslationSources}
          selectedTranslationId={translationId}
          selectedTafseerId={tafseerId}
          onClose={handleCloseOptions}
          onSelectTranslation={handleSelectTranslation}
          onSelectTafseer={handleSelectTafseer}
          onSelectEnglish={handleSelectEnglish}
          onResetTranslation={handleResetTranslation}
          onResetTafseer={handleResetTafseer}
          onAction={handleAyahAction}
        />

        {/* DEDICATED READING APPEARANCE */}

        <ReaderAppearanceModal
          visible={appearanceModalVisible}
          appearance={appearance}
          onSelect={handleSelectAppearance}
          onClose={handleCloseAppearance}
        />
      </View>
    </SafeAreaView>
  );
}
