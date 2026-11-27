import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";
import { BrandColors } from "../../constants/theme";
import parahData from "../../data/quran/parahs.json";

import {
  createTranslationMap,
  getAllSurahs,
  getAyahsByJuz,
  getAyahsBySurah,
  getJuzById,
  getSurahById,
  getTranslationsByRange,
  type QuranAyah,
  type QuranJuz,
  type QuranSurah,
} from "../../database/repositories/quranRepository";

import AyahCard from "./components/AyahCard";
import AyahOptionsModal from "./components/AyahOptionsModal";

import { useQuranSession } from "./QuranSessionContext";
import {
  ENGLISH_TRANSLATIONS,
  URDU_TAFSEERS,
  URDU_TRANSLATIONS,
  type TranslationLanguage,
} from "./readerSources";

import { styles } from "./QuranReaderScreen.styles";

type ReaderContent = {
  surah: QuranSurah | null;
  juz: QuranJuz | null;
  ayahs: QuranAyah[];
  surahs: QuranSurah[];
};

type ReaderTranslationState = {
  content: ReaderContent;
  sourceId: string;
  language: TranslationLanguage;
  translations: Record<number, string>;
  error: string;
};

type ReaderOptionsState =
  | { scope: "global" }
  | { scope: "ayah"; ayah: QuranAyah }
  | null;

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
    tafseerId,
    setTranslation,
    setTafseer,
    resetPreferences,
  } = useQuranSession();

  const [translationState, setTranslationState] =
    useState<ReaderTranslationState | null>(null);

  const translationSources =
    translationLanguage === "en" ? ENGLISH_TRANSLATIONS : URDU_TRANSLATIONS;
  const translationAvailable = translationSources.some(
    (source) => source.id === translationId && source.available,
  );

  // Individual Ayah Tafseer visibility.

  const [expandedTafseers, setExpandedTafseers] = useState<
    Record<number, boolean>
  >({});

  // Reading options modal.

  const [optionsState, setOptionsState] = useState<ReaderOptionsState>(null);

  // Reset local UI state when changing Surah or Parah.
  // Shared Quran session preferences remain unchanged.

  useEffect(() => {
    setExpandedTafseers({});
    setOptionsState(null);
  }, [surahId, juzId]);

  // Collapse expanded Tafseers when the source changes.

  useEffect(() => {
    setExpandedTafseers({});
  }, [tafseerId]);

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

        if (isActive) {
          setTranslationState({
            content: currentContent,
            sourceId: translationId,
            language: translationLanguage,
            translations: map,
            error: "",
          });
        }
      } catch (err) {
        if (isActive) {
          setTranslationState({
            content: currentContent,
            sourceId: translationId,
            language: translationLanguage,
            translations: {},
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

    if (success) {
      setExpandedTafseers({});
      handleCloseOptions();
    }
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
    const source = URDU_TAFSEERS.find((item) => item.id === tafseerId);

    if (!source?.available) {
      return;
    }

    setExpandedTafseers((previous) => ({
      ...previous,
      [ayah.id]: !previous[ayah.id],
    }));
  };

  // Selected Ayah is only used for the popup reference.

  const selectedAyah =
    optionsState?.scope === "ayah" ? optionsState.ayah : null;

  // Render individual Ayah.

  const renderAyah = ({ item, index }: { item: QuranAyah; index: number }) => {
    const currentSurah = content?.surahs.find(
      (surah) => surah.id === item.surah_id,
    );

    const previousAyah = content?.ayahs[index - 1];

    const showSurahDivider =
      isJuzMode && (index === 0 || previousAyah?.surah_id !== item.surah_id);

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

        <AyahCard
          ayah={item}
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
          tafseerText={null}
          tafseerVisible={expandedTafseers[item.id] ?? false}
          tafseerAvailable={false}
          onOpenOptions={handleOpenAyahOptions}
          onToggleTafseer={handleToggleTafseer}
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
      {translationAvailable && !currentTranslation ? (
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
            extraData={currentTranslation}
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
          tafseers={URDU_TAFSEERS}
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
