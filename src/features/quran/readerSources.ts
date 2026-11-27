import type { ReaderSourceOption } from "./components/AyahOptionsModal";
// Supported Quran translation languages.

export type TranslationLanguage = "ur" | "en";

// Default translation language.

export const DEFAULT_TRANSLATION_LANGUAGE: TranslationLanguage = "ur";

// Available translation languages.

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
    available: true,
  },
  {
    id: "en",
    name: "English",
    nativeName: "English",
    available: false,
  },
];

// English translators will be added after dataset verification.

export const ENGLISH_TRANSLATIONS: ReaderSourceOption[] = [];
// Default reading sources.

export const DEFAULT_TRANSLATION_ID = "urdu_maududi";

export const DEFAULT_TAFSEER_ID = "tafseer_maududi";

// Finalized 7 Urdu translations.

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

    // Development only until public release approval.
    available: __DEV__,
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

// Planned 8 Urdu Tafseer sources.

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
    id: "tafseer_maududi",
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
];
