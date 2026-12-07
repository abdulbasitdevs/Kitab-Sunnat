import { usePathname } from "expo-router";
import {
  DEFAULT_READER_DISPLAY_PREFERENCES,
  normalizeReaderFontSize,
  type ReaderDisplayPreferences,
  type ReaderFontSizeKey,
} from "./readerDisplayPreferences";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  getAvailableTranslationSources,
  type QuranTranslationSource,
} from "../../database/repositories/quranRepository";

import {
  getAllTafseerSources,
  type TafseerSource,
} from "../../database/repositories/tafseerRepository";

import type { ReaderSourceOption } from "./components/AyahOptionsModal";

import {
  DEFAULT_TAFSEER_ID,
  DEFAULT_TRANSLATION_ID,
  DEFAULT_TRANSLATION_LANGUAGE,
  normalizeTafseerId,
  resolveDefaultTafseer,
  resolveDefaultTranslation,
  resolveSelectedTafseer,
  resolveTafseerSources,
  resolveTranslationLanguages,
  resolveTranslationSources,
  type TranslationLanguage,
} from "./readerSources";

// ============================================
// QURAN SESSION TYPES
// ============================================

type QuranSessionPreferences = {
  translationLanguage: TranslationLanguage;
  translationId: string;
  tafseerId: string;
  tafseerVisible: boolean;
};

type TranslationLanguageOption = {
  id: TranslationLanguage;
  name: string;
  nativeName: string;
  available: boolean;
};

type QuranSessionContextValue = {
  displayPreferences: ReaderDisplayPreferences;

  setShowArabic: (visible: boolean) => void;

  setShowTranslation: (visible: boolean) => void;

  setReaderFontSize: (key: ReaderFontSizeKey, value: number) => void;

  resetDisplayPreferences: () => void;

  translationLanguage: TranslationLanguage;
  translationId: string;

  tafseerId: string;
  tafseerVisible: boolean;

  // Active language sources.

  translationSources: ReaderSourceOption[];

  // Independent source catalogs.

  urduTranslationSources: ReaderSourceOption[];
  englishTranslationSources: ReaderSourceOption[];

  translationLanguages: TranslationLanguageOption[];

  tafseerSources: ReaderSourceOption[];

  sourcesLoading: boolean;
  sourcesError: string;

  reloadSources: () => void;

  setTranslationLanguage: (language: TranslationLanguage) => boolean;

  setTranslation: (id: string) => boolean;

  setTafseer: (id: string) => boolean;

  resetTranslation: () => boolean;

  resetTafseer: () => boolean;
};

// ============================================
// DEFAULT PREFERENCES
// ============================================

const DEFAULT_PREFERENCES: QuranSessionPreferences = {
  translationLanguage: DEFAULT_TRANSLATION_LANGUAGE,

  translationId: DEFAULT_TRANSLATION_ID,

  tafseerId: DEFAULT_TAFSEER_ID,

  tafseerVisible: false,
};

// ============================================
// CONTEXT
// ============================================

const QuranSessionContext = createContext<QuranSessionContextValue | null>(
  null,
);

// ============================================
// QURAN SESSION ROUTES
// ============================================

const QURAN_SESSION_ROUTES = [
  "/quran",
  "/quran-reader",
  "/quran-reading-mode",
  "/mushaf",
];

// ============================================
// QURAN SESSION PROVIDER
// ============================================

export function QuranSessionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const [preferences, setPreferences] = useState<QuranSessionPreferences>({
    ...DEFAULT_PREFERENCES,
  });

  // ==========================================
  // SHARED READER DISPLAY PREFERENCES
  // ==========================================

  const [displayPreferences, setDisplayPreferences] =
    useState<ReaderDisplayPreferences>({
      ...DEFAULT_READER_DISPLAY_PREFERENCES,
    });

  // ==========================================
  // DATABASE SOURCE STATE
  // ==========================================

  const [databaseSources, setDatabaseSources] = useState<
    QuranTranslationSource[]
  >([]);

  const [databaseTafseerSources, setDatabaseTafseerSources] = useState<
    TafseerSource[]
  >([]);

  const [sourcesLoading, setSourcesLoading] = useState(false);

  const [sourcesError, setSourcesError] = useState("");

  const [sourcesLoaded, setSourcesLoaded] = useState(false);

  const [sourceReloadCount, setSourceReloadCount] = useState(0);

  const isQuranRoute = QURAN_SESSION_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  // ==========================================
  // LOAD AVAILABLE DATABASE SOURCES
  // ==========================================

  useEffect(() => {
    if (!isQuranRoute) {
      return;
    }

    if (sourcesLoaded) {
      return;
    }

    let isActive = true;

    async function loadSources() {
      setSourcesLoading(true);

      setSourcesError("");

      try {
        const [translationSources, tafseerSources] = await Promise.all([
          getAvailableTranslationSources(),

          getAllTafseerSources(),
        ]);

        if (!isActive) return;

        setDatabaseSources(translationSources);

        setDatabaseTafseerSources(tafseerSources);

        setSourcesLoaded(true);
      } catch (error) {
        if (!isActive) return;

        setDatabaseSources([]);

        setDatabaseTafseerSources([]);

        setSourcesError(
          error instanceof Error
            ? error.message
            : "Unable to load Quran reading sources.",
        );
      } finally {
        if (isActive) {
          setSourcesLoading(false);
        }
      }
    }

    void loadSources();

    return () => {
      isActive = false;
    };
  }, [isQuranRoute, sourcesLoaded, sourceReloadCount]);

  // ==========================================
  // RELOAD DATABASE SOURCES
  // ==========================================

  const reloadSources = useCallback(() => {
    setSourcesLoaded(false);

    setSourceReloadCount((previous) => previous + 1);
  }, []);

  // ==========================================
  // URDU TRANSLATION SOURCES
  // ==========================================

  const urduSources = useMemo(() => {
    const sources = resolveTranslationSources("ur", databaseSources);

    // Keep Maududi first.

    return [...sources].sort((a, b) => {
      if (a.id === b.id) return 0;

      if (a.id === DEFAULT_TRANSLATION_ID) {
        return -1;
      }

      if (b.id === DEFAULT_TRANSLATION_ID) {
        return 1;
      }

      return 0;
    });
  }, [databaseSources]);

  // ==========================================
  // ENGLISH TRANSLATION SOURCES
  // ==========================================

  const englishSources = useMemo(
    () => resolveTranslationSources("en", databaseSources),
    [databaseSources],
  );

  // ==========================================
  // AVAILABLE LANGUAGES
  // ==========================================

  const translationLanguages = useMemo(
    () => resolveTranslationLanguages(databaseSources),
    [databaseSources],
  );

  // Preserve active-language source behavior
  // for existing Quran reader components.

  const translationSources =
    preferences.translationLanguage === "en" ? englishSources : urduSources;

  // ==========================================
  // DYNAMIC TAFSEER SOURCES
  // ==========================================

  const tafseerSources = useMemo(() => {
    const sources = resolveTafseerSources(databaseTafseerSources);

    // Keep Tafheem-ul-Quran first.

    return [...sources].sort((a, b) => {
      if (a.id === b.id) return 0;

      if (a.id === DEFAULT_TAFSEER_ID) {
        return -1;
      }

      if (b.id === DEFAULT_TAFSEER_ID) {
        return 1;
      }

      return 0;
    });
  }, [databaseTafseerSources]);

  // ==========================================
  // RESOLVE DEFAULT PREFERENCES
  // ==========================================

  const getDefaultPreferences = useCallback((): QuranSessionPreferences => {
    const defaultUrduSource = resolveDefaultTranslation("ur", urduSources);

    const defaultTafseerSource = resolveDefaultTafseer(tafseerSources);

    return {
      ...DEFAULT_PREFERENCES,

      translationLanguage: "ur",

      translationId: defaultUrduSource ?? "",

      tafseerId: defaultTafseerSource ?? "",

      // Tafseer is hidden by default.

      tafseerVisible: false,
    };
  }, [urduSources, tafseerSources]);

  // ==========================================
  // VALIDATE CURRENT TRANSLATION
  // ==========================================

  useEffect(() => {
    if (!sourcesLoaded) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreferences((previous) => {
      const sources =
        previous.translationLanguage === "en" ? englishSources : urduSources;

      const selectedSource = sources.find(
        (source) => source.id === previous.translationId && source.available,
      );

      if (selectedSource) {
        return previous;
      }

      const defaultSource = resolveDefaultTranslation(
        previous.translationLanguage,
        sources,
      );

      const nextTranslationId = defaultSource ?? "";

      if (previous.translationId === nextTranslationId) {
        return previous;
      }

      return {
        ...previous,

        translationId: nextTranslationId,
      };
    });
  }, [sourcesLoaded, urduSources, englishSources]);

  // ==========================================
  // VALIDATE CURRENT TAFSEER
  // ==========================================

  useEffect(() => {
    if (!sourcesLoaded) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreferences((previous) => {
      const selectedSource = resolveSelectedTafseer(
        previous.tafseerId,
        tafseerSources,
      );

      const nextTafseerId = selectedSource ?? "";

      const selectedStillAvailable = tafseerSources.some(
        (source) =>
          source.id === normalizeTafseerId(previous.tafseerId) &&
          source.available,
      );

      const nextTafseerVisible =
        selectedStillAvailable && previous.tafseerVisible;

      if (
        previous.tafseerId === nextTafseerId &&
        previous.tafseerVisible === nextTafseerVisible
      ) {
        return previous;
      }

      return {
        ...previous,

        tafseerId: nextTafseerId,

        tafseerVisible: nextTafseerVisible,
      };
    });
  }, [sourcesLoaded, tafseerSources]);

  // ==========================================
  // RESET WHEN LEAVING QURAN SECTION
  // ==========================================

  // Keep the selected translation and Tafseer
  // while navigating within Quran screens.
  //
  // Visiting the sources and credits screen
  // does not reset the reading session.

  useEffect(() => {
    if (!isQuranRoute && pathname !== "/sources") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreferences(getDefaultPreferences());
    }
  }, [isQuranRoute, pathname, getDefaultPreferences]);

  // ==========================================
  // CHANGE TRANSLATION LANGUAGE
  // ==========================================

  const setTranslationLanguage = useCallback(
    (language: TranslationLanguage): boolean => {
      const languageOption = translationLanguages.find(
        (item) => item.id === language,
      );

      if (!languageOption?.available) {
        return false;
      }

      const sources = language === "en" ? englishSources : urduSources;

      const defaultSource = resolveDefaultTranslation(language, sources);

      if (!defaultSource) {
        return false;
      }

      setPreferences((previous) => {
        if (
          previous.translationLanguage === language &&
          sources.some(
            (source) =>
              source.id === previous.translationId && source.available,
          )
        ) {
          return previous;
        }

        return {
          ...previous,

          translationLanguage: language,

          translationId: defaultSource,
        };
      });

      return true;
    },
    [translationLanguages, englishSources, urduSources],
  );

  // ==========================================
  // CHANGE TRANSLATOR
  // ==========================================

  // Supports direct switching between any
  // available Urdu or English translation.
  //
  // Language and source ID are updated together.

  const setTranslation = useCallback(
    (id: string): boolean => {
      const urduSource = urduSources.find(
        (source) => source.id === id && source.available,
      );

      const englishSource = englishSources.find(
        (source) => source.id === id && source.available,
      );

      if (!urduSource && !englishSource) {
        return false;
      }

      const nextLanguage: TranslationLanguage = urduSource ? "ur" : "en";

      setPreferences((previous) => {
        if (
          previous.translationId === id &&
          previous.translationLanguage === nextLanguage
        ) {
          return previous;
        }

        return {
          ...previous,

          translationLanguage: nextLanguage,

          translationId: id,
        };
      });

      return true;
    },
    [urduSources, englishSources],
  );

  // ==========================================
  // CHANGE TAFSEER
  // ==========================================

  const setTafseer = useCallback(
    (id: string): boolean => {
      const normalizedId = normalizeTafseerId(id);

      const source = tafseerSources.find((item) => item.id === normalizedId);

      if (!source?.available) {
        return false;
      }

      setPreferences((previous) => {
        if (previous.tafseerId === normalizedId && previous.tafseerVisible) {
          return previous;
        }

        return {
          ...previous,

          tafseerId: normalizedId,

          tafseerVisible: true,
        };
      });

      return true;
    },
    [tafseerSources],
  );

  // ==========================================
  // HIDE TAFSEER
  // ==========================================

  // Hide Tafseer without changing
  // the selected Tafseer source.

  // ==========================================
  // RESET TRANSLATION ONLY
  // ==========================================

  // Restore default Maududi Urdu translation.
  //
  // Do not change Tafseer source or visibility.

  const resetTranslation = useCallback((): boolean => {
    const defaultSource = resolveDefaultTranslation("ur", urduSources);

    if (!defaultSource) {
      return false;
    }

    setPreferences((previous) => {
      if (
        previous.translationLanguage === "ur" &&
        previous.translationId === defaultSource
      ) {
        return previous;
      }

      return {
        ...previous,

        translationLanguage: "ur",

        translationId: defaultSource,
      };
    });

    return true;
  }, [urduSources]);

  // ==========================================
  // RESET TAFSEER ONLY
  // ==========================================

  // Restore default Tafheem-ul-Quran.
  //
  // Restore hidden-by-default behavior.
  // Do not change the selected translation.

  const resetTafseer = useCallback((): boolean => {
    const defaultSource = resolveDefaultTafseer(tafseerSources);

    if (!defaultSource) {
      return false;
    }

    setPreferences((previous) => {
      if (previous.tafseerId === defaultSource && !previous.tafseerVisible) {
        return previous;
      }

      return {
        ...previous,

        tafseerId: defaultSource,

        tafseerVisible: false,
      };
    });

    return true;
  }, [tafseerSources]);

  // ==========================================
  // SHOW OR HIDE ARABIC
  // ==========================================

  const setShowArabic = useCallback((visible: boolean) => {
    setDisplayPreferences((previous) => ({
      ...previous,

      showArabic: visible,
    }));
  }, []);

  // ==========================================
  // SHOW OR HIDE TRANSLATION
  // ==========================================

  const setShowTranslation = useCallback((visible: boolean) => {
    setDisplayPreferences((previous) => ({
      ...previous,

      showTranslation: visible,
    }));
  }, []);

  // ==========================================
  // CHANGE READER FONT SIZE
  // ==========================================

  const setReaderFontSize = useCallback(
    (key: ReaderFontSizeKey, value: number) => {
      const normalizedValue = normalizeReaderFontSize(key, value);

      setDisplayPreferences((previous) => {
        if (previous[key] === normalizedValue) {
          return previous;
        }

        return {
          ...previous,

          [key]: normalizedValue,
        };
      });
    },
    [],
  );

  // ==========================================
  // RESET READER DISPLAY SETTINGS
  // ==========================================

  const resetDisplayPreferences = useCallback(() => {
    setDisplayPreferences({
      ...DEFAULT_READER_DISPLAY_PREFERENCES,
    });
  }, []);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = useMemo<QuranSessionContextValue>(
    () => ({
      displayPreferences,

      setShowArabic,
      setShowTranslation,
      setReaderFontSize,
      resetDisplayPreferences,

      translationLanguage: preferences.translationLanguage,

      translationId: preferences.translationId,

      tafseerId: preferences.tafseerId,

      tafseerVisible: preferences.tafseerVisible,

      translationSources,

      urduTranslationSources: urduSources,

      englishTranslationSources: englishSources,

      translationLanguages,

      tafseerSources,

      sourcesLoading: isQuranRoute && sourcesLoading,

      sourcesError,
      reloadSources,

      setTranslationLanguage,

      setTranslation,

      setTafseer,

      resetTranslation,

      resetTafseer,
    }),
    [
      displayPreferences,
      setShowArabic,
      setShowTranslation,
      setReaderFontSize,
      resetDisplayPreferences,

      preferences,
      translationSources,
      urduSources,
      englishSources,
      translationLanguages,
      tafseerSources,
      sourcesLoading,
      isQuranRoute,
      sourcesError,
      reloadSources,
      setTranslationLanguage,
      setTranslation,
      setTafseer,
      resetTranslation,
      resetTafseer,
    ],
  );

  return (
    <QuranSessionContext.Provider value={value}>
      {children}
    </QuranSessionContext.Provider>
  );
}

// ============================================
// ACCESS QURAN SESSION
// ============================================

export function useQuranSession() {
  const context = useContext(QuranSessionContext);

  if (!context) {
    throw new Error(
      "useQuranSession must be used inside QuranSessionProvider.",
    );
  }

  return context;
}
