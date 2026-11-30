import type { QuranTranslationSource } from "../../database/repositories/quranRepository";

import type { TafseerSource } from "../../database/repositories/tafseerRepository";

import type { ReaderSourceOption } from "./components/AyahOptionsModal";

// --------------------------------------------------
// SUPPORTED TRANSLATION LANGUAGES
// --------------------------------------------------

export type TranslationLanguage = "ur" | "en";

export const DEFAULT_TRANSLATION_LANGUAGE: TranslationLanguage = "ur";

export const TRANSLATION_LANGUAGES: {
  id: TranslationLanguage;
  name: string;
  nativeName: string;
  available: boolean;
}[] = [
  {
    id: "ur",
    name: "Urdu",
    nativeName: "اردو",
    available: false,
  },
  {
    id: "en",
    name: "English",
    nativeName: "English",
    available: false,
  },
];

// --------------------------------------------------
// DEFAULT READING SOURCES
// --------------------------------------------------

export const DEFAULT_TRANSLATION_ID = "urdu_maududi";

export const DEFAULT_TAFSEER_ID = "urdu_tafheem_ul_quran";

// --------------------------------------------------
// ENGLISH TRANSLATION CATALOG
// --------------------------------------------------

export const ENGLISH_TRANSLATIONS: ReaderSourceOption[] = [];

// --------------------------------------------------
// URDU TRANSLATION CATALOG
// --------------------------------------------------

export const URDU_TRANSLATIONS: ReaderSourceOption[] = [
  {
    id: "urdu_junagarhi",
    name: "محمد جوناگڑھی",
    available: false,
  },
  {
    id: "urdu_jalandhry",
    name: "فتح محمد جالندھری",
    available: false,
  },
  {
    id: "urdu_maududi",
    name: "ابوالاعلیٰ مودودی",
    available: false,
  },
  {
    id: "urdu_taqi_usmani",
    name: "محمد تقی عثمانی",
    available: false,
  },
  {
    id: "urdu_israr_ahmed",
    name: "اسرار احمد",
    available: false,
  },
  {
    id: "urdu_thanvi",
    name: "اشرف علی تھانوی",
    available: false,
  },
  {
    id: "urdu_abdussalam_bhutvi",
    name: "عبدالسلام بن محمد",
    available: false,
  },
];

// --------------------------------------------------
// URDU TAFSEER CATALOG
// --------------------------------------------------

export const URDU_TAFSEERS: ReaderSourceOption[] = [
  {
    id: "tafseer_ahsan_ul_bayan",
    name: "احسن البیان",
    author: "صلاح الدین یوسف",
    available: false,
  },
  {
    // Book attribution requires verification.
    id: "tafseer_jalandhry",
    name: "تفسیر قرآن مجید",
    author: "فتح محمد جالندھری",
    available: false,
  },
  {
    id: "urdu_tafheem_ul_quran",
    name: "تفہیم القرآن",
    author: "ابوالاعلیٰ مودودی",
    available: false,
  },
  {
    id: "tafseer_taqi_usmani",
    name: "آسان ترجمہ قرآن",
    author: "تقی عثمانی",
    available: false,
  },
  {
    id: "tafseer_israr_ahmed",
    name: "بیان القرآن",
    author: "اسرار احمد",
    available: false,
  },
  {
    id: "tafseer_thanvi",
    name: "بیان القرآن",
    author: "اشرف علی تھانوی",
    available: false,
  },
  {
    id: "tafseer_abdussalam_bhutvi",
    name: "تفسیر القرآن الکریم",
    author: "عبدالسلام بن محمد",
    available: false,
  },
  {
    id: "tafseer_ibn_kathir",
    name: "تفسیر ابن کثیر",
    author: "حافظ ابن کثیر",
    available: false,
  },
  {
    id: "tafseer_wahiduddin_khan",
    name: "تذکیر القرآن",
    author: "وحید الدین خان",
    available: false,
  },
];

// --------------------------------------------------
// LEGACY TAFSEER ID COMPATIBILITY
// --------------------------------------------------

const LEGACY_TAFSEER_IDS: Readonly<Record<string, string>> = {
  tafseer_maududi: "urdu_tafheem_ul_quran",
};

// Preserve compatibility with previously saved
// Tafseer preferences.

export function normalizeTafseerId(sourceId: string): string {
  return LEGACY_TAFSEER_IDS[sourceId] ?? sourceId;
}

// --------------------------------------------------
// DYNAMIC TRANSLATION SOURCE RESOLUTION
// --------------------------------------------------

export function resolveTranslationSources(
  language: TranslationLanguage,
  databaseSources: readonly QuranTranslationSource[],
): ReaderSourceOption[] {
  const catalog = language === "en" ? ENGLISH_TRANSLATIONS : URDU_TRANSLATIONS;

  const matchingSources = databaseSources.filter(
    (source) => source.language === language,
  );

  const availableIds = new Set(matchingSources.map((source) => source.id));

  const catalogIds = new Set(catalog.map((source) => source.id));

  // Preserve finalized scholar names
  // and display order.

  const resolvedSources: ReaderSourceOption[] = catalog.map((source) => ({
    ...source,
    available: availableIds.has(source.id),
  }));

  // Automatically include additional verified
  // translation sources from the database.

  for (const source of matchingSources) {
    if (catalogIds.has(source.id)) {
      continue;
    }

    resolvedSources.push({
      id: source.id,

      name:
        language === "ur"
          ? source.translator_name_urdu || source.translator_name
          : source.translator_name,

      available: true,
    });

    catalogIds.add(source.id);
  }

  return resolvedSources;
}

// --------------------------------------------------
// DYNAMIC TRANSLATION LANGUAGE AVAILABILITY
// --------------------------------------------------

export function resolveTranslationLanguages(
  databaseSources: readonly QuranTranslationSource[],
): typeof TRANSLATION_LANGUAGES {
  return TRANSLATION_LANGUAGES.map((language) => ({
    ...language,

    available: databaseSources.some(
      (source) => source.language === language.id,
    ),
  }));
}

// --------------------------------------------------
// DEFAULT AVAILABLE TRANSLATION
// --------------------------------------------------

export function resolveDefaultTranslation(
  language: TranslationLanguage,
  sources: readonly ReaderSourceOption[],
): string | null {
  const availableSources = sources.filter((source) => source.available);

  if (language === "ur") {
    const preferredSource = availableSources.find(
      (source) => source.id === DEFAULT_TRANSLATION_ID,
    );

    if (preferredSource) {
      return preferredSource.id;
    }
  }

  return availableSources[0]?.id ?? null;
}

// --------------------------------------------------
// DYNAMIC TAFSEER SOURCE RESOLUTION
// --------------------------------------------------

export function resolveTafseerSources(
  databaseSources: readonly TafseerSource[],
): ReaderSourceOption[] {
  // Current reader catalog contains Urdu Tafseers.

  const matchingSources = databaseSources.filter(
    (source) => source.language === "ur",
  );

  const availableIds = new Set(matchingSources.map((source) => source.id));

  const catalogIds = new Set(URDU_TAFSEERS.map((source) => source.id));

  // Preserve the planned Tafseer catalog and
  // determine availability from the database.

  const resolvedSources: ReaderSourceOption[] = URDU_TAFSEERS.map((source) => ({
    ...source,
    available: availableIds.has(source.id),
  }));

  // Automatically include additional verified
  // Urdu Tafseer sources from the database.

  for (const source of matchingSources) {
    if (catalogIds.has(source.id)) {
      continue;
    }

    resolvedSources.push({
      id: source.id,

      name: source.bookNameUrdu || source.bookName,

      author: source.authorNameUrdu || source.authorName,

      available: true,
    });

    catalogIds.add(source.id);
  }

  return resolvedSources;
}

// --------------------------------------------------
// DEFAULT AVAILABLE TAFSEER
// --------------------------------------------------

export function resolveDefaultTafseer(
  sources: readonly ReaderSourceOption[],
): string | null {
  const availableSources = sources.filter((source) => source.available);

  const preferredSource = availableSources.find(
    (source) => source.id === DEFAULT_TAFSEER_ID,
  );

  if (preferredSource) {
    return preferredSource.id;
  }

  return availableSources[0]?.id ?? null;
}

// --------------------------------------------------
// RESOLVE PREVIOUSLY SELECTED TAFSEER
// --------------------------------------------------

export function resolveSelectedTafseer(
  selectedSourceId: string | null | undefined,
  sources: readonly ReaderSourceOption[],
): string | null {
  if (selectedSourceId) {
    const normalizedId = normalizeTafseerId(selectedSourceId);

    const selectedSource = sources.find(
      (source) => source.id === normalizedId && source.available,
    );

    if (selectedSource) {
      return selectedSource.id;
    }
  }

  return resolveDefaultTafseer(sources);
}
