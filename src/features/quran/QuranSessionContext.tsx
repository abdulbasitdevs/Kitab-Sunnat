import { usePathname } from "expo-router";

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
  translationLanguage: TranslationLanguage;
  translationId: string;
  tafseerId: string;
  tafseerVisible: boolean;

  translationSources: ReaderSourceOption[];
  translationLanguages: TranslationLanguageOption[];
  tafseerSources: ReaderSourceOption[];

  sourcesLoading: boolean;
  sourcesError: string;

  reloadSources: () => void;

  setTranslationLanguage: (language: TranslationLanguage) => boolean;

  setTranslation: (id: string) => boolean;
  setTafseer: (id: string) => boolean;

  hideTafseer: () => void;

  resetPreferences: () => boolean;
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

const QuranSessionContext = createContext<QuranSessionContextValue | null>(
  null,
);

// Routes belonging to the Quran reading session.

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

  // Actual available translation sources
  // from the verified SQLite database.

  const [databaseSources, setDatabaseSources] = useState<
    QuranTranslationSource[]
  >([]);

  // Actual available Tafseer sources
  // from the verified SQLite database.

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
      setSourcesLoading(false);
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

        if (!isActive) {
          return;
        }

        setDatabaseSources(translationSources);

        setDatabaseTafseerSources(tafseerSources);

        setSourcesLoaded(true);
      } catch (error) {
        if (!isActive) {
          return;
        }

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

  // Retry source loading if necessary.

  const reloadSources = useCallback(() => {
    setSourcesLoaded(false);

    setSourceReloadCount((previous) => previous + 1);
  }, []);

  // ==========================================
  // DYNAMIC TRANSLATION SOURCES
  // ==========================================

  const urduSources = useMemo(
    () => resolveTranslationSources("ur", databaseSources),
    [databaseSources],
  );

  const englishSources = useMemo(
    () => resolveTranslationSources("en", databaseSources),
    [databaseSources],
  );

  const translationLanguages = useMemo(
    () => resolveTranslationLanguages(databaseSources),
    [databaseSources],
  );

  const translationSources =
    preferences.translationLanguage === "en" ? englishSources : urduSources;

  // ==========================================
  // DYNAMIC TAFSEER SOURCES
  // ==========================================

  const tafseerSources = useMemo(
    () => resolveTafseerSources(databaseTafseerSources),
    [databaseTafseerSources],
  );

  // ==========================================
  // RESOLVE DEFAULT PREFERENCES
  // ==========================================

  const getDefaultPreferences = useCallback((): QuranSessionPreferences => {
    const defaultUrduSource = resolveDefaultTranslation("ur", urduSources);

    const defaultTafseerSource = resolveDefaultTafseer(tafseerSources);

    return {
      ...DEFAULT_PREFERENCES,

      translationId: defaultUrduSource ?? "",

      tafseerId: defaultTafseerSource ?? "",

      // Tafseer remains hidden by default.

      tafseerVisible: false,
    };
  }, [urduSources, tafseerSources]);

  // ==========================================
  // VALIDATE CURRENT TRANSLATION SELECTION
  // ==========================================

  useEffect(() => {
    if (!sourcesLoaded) {
      return;
    }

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
  // VALIDATE CURRENT TAFSEER SELECTION
  // ==========================================

  useEffect(() => {
    if (!sourcesLoaded) {
      return;
    }

    setPreferences((previous) => {
      const selectedSource = resolveSelectedTafseer(
        previous.tafseerId,
        tafseerSources,
      );

      const nextTafseerId = selectedSource ?? "";

      // Never display Tafseer if the selected
      // source is no longer available.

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
  // RESET WHEN LEAVING QURAN
  // ==========================================

  useEffect(() => {
    if (!isQuranRoute && pathname !== "/sources") {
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

  const setTranslation = useCallback(
    (id: string): boolean => {
      const source = translationSources.find((item) => item.id === id);

      if (!source?.available) {
        return false;
      }

      setPreferences((previous) => ({
        ...previous,

        translationId: id,
      }));

      return true;
    },
    [translationSources],
  );

  // ==========================================
  // CHANGE TAFSEER
  // ==========================================

  const setTafseer = useCallback(
    (id: string): boolean => {
      const normalizedId = normalizeTafseerId(id);

      const source = tafseerSources.find((item) => item.id === normalizedId);

      // Prevent unavailable Tafseer selection.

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
  // selected translation or Tafseer source.

  const hideTafseer = useCallback(() => {
    setPreferences((previous) => {
      if (!previous.tafseerVisible) {
        return previous;
      }

      return {
        ...previous,

        tafseerVisible: false,
      };
    });
  }, []);

  // ==========================================
  // RESTORE DEFAULT PREFERENCES
  // ==========================================

  const resetPreferences = useCallback((): boolean => {
    setPreferences(getDefaultPreferences());

    return true;
  }, [getDefaultPreferences]);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = useMemo<QuranSessionContextValue>(
    () => ({
      translationLanguage: preferences.translationLanguage,

      translationId: preferences.translationId,

      tafseerId: preferences.tafseerId,

      tafseerVisible: preferences.tafseerVisible,

      translationSources,

      translationLanguages,

      tafseerSources,

      sourcesLoading,

      sourcesError,

      reloadSources,

      setTranslationLanguage,

      setTranslation,

      setTafseer,

      hideTafseer,

      resetPreferences,
    }),
    [
      preferences,
      translationSources,
      translationLanguages,
      tafseerSources,
      sourcesLoading,
      sourcesError,
      reloadSources,
      setTranslationLanguage,
      setTranslation,
      setTafseer,
      hideTafseer,
      resetPreferences,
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
