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
  DEFAULT_TAFSEER_ID,
  DEFAULT_TRANSLATION_ID,
  DEFAULT_TRANSLATION_LANGUAGE,
  ENGLISH_TRANSLATIONS,
  TRANSLATION_LANGUAGES,
  URDU_TAFSEERS,
  URDU_TRANSLATIONS,
  type TranslationLanguage,
} from "./readerSources";

// Quran session preferences.

type QuranSessionPreferences = {
  translationLanguage: TranslationLanguage;
  translationId: string;
  tafseerId: string;
};

// Quran session context.

type QuranSessionContextValue = {
  translationLanguage: TranslationLanguage;
  translationId: string;
  tafseerId: string;

  setTranslationLanguage: (language: TranslationLanguage) => boolean;

  setTranslation: (id: string) => boolean;
  setTafseer: (id: string) => boolean;

  resetPreferences: () => boolean;
};

// Default Quran reading preferences.

const DEFAULT_PREFERENCES: QuranSessionPreferences = {
  translationLanguage: DEFAULT_TRANSLATION_LANGUAGE,
  translationId: DEFAULT_TRANSLATION_ID,
  tafseerId: DEFAULT_TAFSEER_ID,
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

// Get translation sources for a specific language.

function getLanguageSources(language: TranslationLanguage) {
  return language === "en" ? ENGLISH_TRANSLATIONS : URDU_TRANSLATIONS;
}

export function QuranSessionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const [preferences, setPreferences] = useState<QuranSessionPreferences>({
    ...DEFAULT_PREFERENCES,
  });

  const isQuranRoute = QURAN_SESSION_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  // Reset preferences when leaving Quran.

  useEffect(() => {
    if (!isQuranRoute && pathname !== "/sources") {
      setPreferences({
        ...DEFAULT_PREFERENCES,
      });
    }
  }, [isQuranRoute, pathname]);

  // Change translation language for the entire Quran session.

  const setTranslationLanguage = useCallback(
    (language: TranslationLanguage): boolean => {
      const languageOption = TRANSLATION_LANGUAGES.find(
        (item) => item.id === language,
      );

      if (!languageOption?.available) {
        return false;
      }

      const sources = getLanguageSources(language);

      // Prefer Maududi for Urdu.
      // For English, use the first available translator
      // until a dedicated default is finalized.

      const defaultSource =
        language === "ur"
          ? (sources.find(
              (item) => item.id === DEFAULT_TRANSLATION_ID && item.available,
            ) ?? sources.find((item) => item.available))
          : sources.find((item) => item.available);

      if (!defaultSource) {
        return false;
      }

      setPreferences((previous) => {
        if (previous.translationLanguage === language) {
          return previous;
        }

        return {
          ...previous,
          translationLanguage: language,
          translationId: defaultSource.id,
        };
      });

      return true;
    },
    [],
  );

  // Change translator for the selected language.

  const setTranslation = useCallback(
    (id: string): boolean => {
      const sources = getLanguageSources(preferences.translationLanguage);

      const source = sources.find((item) => item.id === id);

      if (!source?.available) {
        return false;
      }

      setPreferences((previous) => ({
        ...previous,
        translationId: id,
      }));

      return true;
    },
    [preferences.translationLanguage],
  );

  // Change Tafseer independently of translation language.

  const setTafseer = useCallback((id: string): boolean => {
    const source = URDU_TAFSEERS.find((item) => item.id === id);

    if (!source?.available) {
      return false;
    }

    setPreferences((previous) => ({
      ...previous,
      tafseerId: id,
    }));

    return true;
  }, []);

  // Restore default Quran reading preferences.

  const resetPreferences = useCallback((): boolean => {
    setPreferences({
      ...DEFAULT_PREFERENCES,
    });

    return true;
  }, []);

  const value = useMemo<QuranSessionContextValue>(
    () => ({
      translationLanguage: preferences.translationLanguage,

      translationId: preferences.translationId,
      tafseerId: preferences.tafseerId,

      setTranslationLanguage,
      setTranslation,
      setTafseer,
      resetPreferences,
    }),
    [
      preferences,
      setTranslationLanguage,
      setTranslation,
      setTafseer,
      resetPreferences,
    ],
  );

  return (
    <QuranSessionContext.Provider value={value}>
      {children}
    </QuranSessionContext.Provider>
  );
}

// Access shared Quran session preferences.

export function useQuranSession() {
  const context = useContext(QuranSessionContext);

  if (!context) {
    throw new Error(
      "useQuranSession must be used inside QuranSessionProvider.",
    );
  }

  return context;
}
