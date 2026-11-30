import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  getTafseerByAyah,
  type TafseerNote,
} from "../../database/repositories/tafseerRepository";

import AppHeader from "../../components/AppHeader";
import { BrandColors } from "../../constants/theme";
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

import AyahCard from "./components/AyahCard";
import AyahOptionsModal from "./components/AyahOptionsModal";
import BismillahCard from "./components/BismillahCard";
import { useQuranSession } from "./QuranSessionContext";

import { type TranslationLanguage } from "./readerSources";

import { styles } from "./QuranReaderScreen.styles";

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

type ReaderOptionsState =
  | { scope: "global" }
  | { scope: "ayah"; ayah: QuranAyah }
  | null;

// Al-Fatiha already contains Bismillah as Ayah 1. At-Tawbah has no opening Bismillah.
function hasOpeningBismillah(ayah: QuranAyah): boolean {
  return ayah.ayah_number === 1 && ayah.surah_id !== 1 && ayah.surah_id !== 9;
}

// Comparison only: tolerate Arabic diacritics and the alef-wasla spelling.
// Never normalize or rewrite the displayed Quran text itself.
function normalizeOpeningWord(word: string): string {
  return word
    .normalize("NFC")
    .replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/\u0671/g, "\u0627");
}

// Some Tanzil first-Ayah records include the unnumbered opening Bismillah.
// Separate it only at a known Surah opening, using complete matching words.
// Keep the original record intact and never remove an entire Ayah.
function withoutOpeningBismillah(
  ayah: QuranAyah,
  bismillah: string,
): QuranAyah {
  if (!hasOpeningBismillah(ayah)) return ayah;

  const openingWords = bismillah.trim().split(/\s+/u);
  const text = ayah.text_arabic.trimStart();
  const prefix = text.match(/^(\S+\s+){4}/u)?.[0];

  if (openingWords.length !== 4 || !prefix) return ayah;

  const prefixWords = prefix.trim().split(/\s+/u);
  const matches = openingWords.every(
    (word, index) =>
      normalizeOpeningWord(word) === normalizeOpeningWord(prefixWords[index]),
  );

  if (!matches) return ayah;

  const remainingText = text.slice(prefix.length);
  if (!remainingText.trim()) return ayah;

  return { ...ayah, text_arabic: remainingText };
}

export default function QuranReaderScreen() {
  const router = useRouter();

  const { surahId, juzId } = useLocalSearchParams<{
    surahId?: string;
    juzId?: string;
  }>();

  const isJuzMode = juzId !== undefined;
  const selectedId = Number(isJuzMode ? juzId : surahId);

  const [content, setContent] = useState<ReaderContent | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // Shared Quran reading session preferences.

  const {
    translationLanguage,
    translationId,
    translationSources,
    sourcesLoading,
    sourcesError,
    reloadSources,
    tafseerId,
    tafseerSources,
    tafseerVisible,
    setTranslation,
    setTafseer,
    resetPreferences,
  } = useQuranSession();

  const [translationState, setTranslationState] =
    useState<ReaderTranslationState | null>(null);

  const translationAvailable = translationSources.some(
    (source) => source.id === translationId && source.available,
  );

  // Individual Ayah Tafseer visibility.

  const [expandedTafseers, setExpandedTafseers] = useState<
    Record<number, boolean>
  >({});

  type TafseerResult = {
    sourceId: string;
    notes: TafseerNote[];
    error: string;
  };

  const [tafseerResults, setTafseerResults] = useState<
    Record<number, TafseerResult>
  >({});

  const [tafseerRetryCount, setTafseerRetryCount] = useState(0);
  // Cache successful and pending Tafseer requests.
  // Failed requests are removed so they can be retried.

  const tafseerCache = useRef<Map<string, Promise<TafseerNote[]>>>(new Map());
  const tafseerAvailable = tafseerSources.some(
    (source) => source.id === tafseerId && source.available,
  );

  // Reading options modal.

  const [optionsState, setOptionsState] = useState<ReaderOptionsState>(null);

  // Reset local UI state when changing Surah or Parah.
  // Shared Quran session preferences remain unchanged.

  useEffect(() => {
    setExpandedTafseers({});
    setOptionsState(null);
  }, [surahId, juzId]);

  // Clear cached notes when changing Tafseer
  // source or reading content.

  useEffect(() => {
    tafseerCache.current.clear();
    setTafseerResults({});
  }, [tafseerId, content]);

  // Hide all individually expanded Tafseers
  // when Tafseer visibility is disabled.

  useEffect(() => {
    if (!tafseerVisible) {
      setExpandedTafseers({});
    }
  }, [tafseerVisible]);

  // Load Tafseer only for expanded Ayahs.

  // Load Tafseer only for expanded Ayahs.
  // Reuse completed and pending SQLite requests.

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

      // Remove failed requests to allow retry.
      // Do not delete a newer request for the same key.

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

  // Load Quran content from SQLite.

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
        } else {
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
        }
      } catch (err) {
        if (!isActive) return;

        setError(
          err instanceof Error ? err.message : "Unable to load Quran content.",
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

  // Load the selected translation in one batch without resetting scroll.
  useEffect(() => {
    let isActive = true;
    setTranslationState(null);

    if (!content || !translationAvailable) return;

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

        // Reuse Al-Fatiha 1:1 from the selected source. Only fetch it
        // separately when the visible range contains an opening Bismillah.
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
      } catch (err) {
        if (isActive) {
          setTranslationState({
            content: currentContent,
            sourceId: translationId,
            language: translationLanguage,
            translations: {},
            bismillahTranslation: null,
            error:
              err instanceof Error
                ? err.message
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

  // Never show a previous Surah's or translator's text.
  const currentTranslation =
    translationAvailable &&
    translationState?.content === content &&
    translationState?.sourceId === translationId &&
    translationState?.language === translationLanguage
      ? translationState
      : null;

  // Back navigation.

  const handleBack = () => {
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

  // Open reading settings from the gear icon.

  const handleOpenSettings = () => {
    setOptionsState({
      scope: "global",
    });
  };

  // Open reading settings from an Ayah.

  const handleOpenAyahOptions = (ayah: QuranAyah) => {
    setOptionsState({
      scope: "ayah",
      ayah,
    });
  };

  // Close reading options.

  const handleCloseOptions = () => {
    setOptionsState(null);
  };

  // Change translation for the entire Quran session.

  const handleSelectTranslation = (sourceId: string) => {
    if (!optionsState) return;

    const success = setTranslation(sourceId);

    if (success) {
      handleCloseOptions();
    }
  };

  // Change Tafseer for the entire Quran session.

  const handleSelectTafseer = (sourceId: string) => {
    if (!optionsState) return;

    const success = setTafseer(sourceId);

    if (!success) return;

    setTafseerResults({});

    setTafseerRetryCount((previous) => previous + 1);

    if (optionsState.scope === "ayah") {
      setExpandedTafseers({
        [optionsState.ayah.id]: true,
      });
    } else {
      setExpandedTafseers({});
    }

    handleCloseOptions();
  };

  // Restore default Quran session preferences.

  const handleResetOptions = () => {
    if (!optionsState) return;

    const success = resetPreferences();

    if (success) {
      setExpandedTafseers({});
      handleCloseOptions();
    }
  };

  // Show or hide individual Ayah Tafseer.

  const handleToggleTafseer = (ayah: QuranAyah) => {
    if (!tafseerAvailable) {
      return;
    }

    if (!tafseerVisible) {
      const success = setTafseer(tafseerId);

      if (!success) return;
    }

    setExpandedTafseers((previous) => ({
      ...previous,

      [ayah.id]: !tafseerVisible || !previous[ayah.id],
    }));
  };

  // Selected Ayah is only used for the popup reference.

  const selectedAyah =
    optionsState?.scope === "ayah" ? optionsState.ayah : null;

  // Render individual Ayah.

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

        {showBismillah && openingArabic ? (
          <BismillahCard
            arabicText={openingArabic}
            translation={currentTranslation?.bismillahTranslation ?? null}
            translationLanguage={translationLanguage === "en" ? "en" : "ur"}
          />
        ) : null}

        <AyahCard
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
          onRetryTafseer={() => {
            tafseerCache.current.delete(`${tafseerId}:${item.id}`);

            setTafseerResults((previous) => {
              const next = { ...previous };

              delete next[item.id];

              return next;
            });

            setTafseerRetryCount((previous) => previous + 1);
          }}
          onOpenOptions={() => handleOpenAyahOptions(item)}
          onToggleTafseer={() => handleToggleTafseer(item)}
        />
      </View>
    );
  };

  // Render Surah or Parah information.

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

    if (!content.surah) return null;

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

  const renderListHeader = () => (
    <View>
      {renderReaderHeader()}

      {sourcesLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={BrandColors.primary} />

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
          <ActivityIndicator size="small" color={BrandColors.primary} />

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

  // Quran source attribution.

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

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* FIXED HEADER */}

        <View style={styles.header}>
          <AppHeader
            title={headerTitle}
            arabicTitle={headerArabicTitle}
            onBack={handleBack}
            onSettingsPress={handleOpenSettings}
          />
        </View>

        {/* LOADING STATE */}

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={BrandColors.primary} />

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

        {/* READING OPTIONS MODAL */}

        <AyahOptionsModal
          visible={optionsState !== null}
          scope={optionsState?.scope ?? "global"}
          ayahReference={
            selectedAyah
              ? `${selectedAyah.surah_id}:${selectedAyah.ayah_number}`
              : undefined
          }
          translations={translationSources}
          selectedTranslationId={translationId}
          selectedTafseerId={tafseerId}
          onClose={handleCloseOptions}
          onSelectTranslation={handleSelectTranslation}
          onSelectTafseer={handleSelectTafseer}
          onReset={handleResetOptions}
        />
      </View>
    </SafeAreaView>
  );
}
