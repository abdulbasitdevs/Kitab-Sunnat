import { BrandColors } from "../../constants/theme";

// ============================================
// READING APPEARANCE TYPES
// ============================================

export type ReaderAppearance = "light" | "sepia" | "dark";

// ============================================
// DEFAULT READING APPEARANCE
// ============================================

export const DEFAULT_READER_APPEARANCE: ReaderAppearance = "light";

// ============================================
// THEME COLOR TYPES
// ============================================

export type ReaderAppearanceColors = {
  background: string;

  card: string;

  surface: string;

  border: string;

  primary: string;

  secondary: string;

  text: string;

  arabicText: string;

  translationText: string;

  tafseerText: string;

  muted: string;

  headerBackground: string;

  headerText: string;

  headerAccent: string;

  headerButton: string;

  badgeBackground: string;

  badgeText: string;

  buttonBackground: string;

  buttonText: string;

  selectedBackground: string;

  selectedBorder: string;

  divider: string;

  overlay: string;

  error: string;
};

// ============================================
// LIGHT APPEARANCE
// ============================================

// Preserve the application's existing
// brand colors as the default appearance.

const LIGHT_APPEARANCE: ReaderAppearanceColors = {
  background: BrandColors.background,

  card: BrandColors.white,

  surface: "#F3F6F2",

  border: BrandColors.border,

  primary: BrandColors.primary,

  secondary: BrandColors.secondary,

  text: BrandColors.text,

  arabicText: BrandColors.primary,

  translationText: BrandColors.text,

  tafseerText: BrandColors.text,

  muted: BrandColors.muted,

  headerBackground: BrandColors.primary,

  headerText: BrandColors.white,

  headerAccent: BrandColors.lightGold,

  headerButton: BrandColors.secondary,

  badgeBackground: BrandColors.primary,

  badgeText: BrandColors.white,

  buttonBackground: BrandColors.lightGreen,

  buttonText: BrandColors.primary,

  selectedBackground: BrandColors.lightGreen,

  selectedBorder: BrandColors.primary,

  divider: BrandColors.border,

  overlay: "rgba(10, 30, 22, 0.48)",

  error: "#B42318",
};

// ============================================
// SEPIA APPEARANCE
// ============================================

// Warm paper-style appearance.

const SEPIA_APPEARANCE: ReaderAppearanceColors = {
  background: "#EFE6D4",

  card: "#FAF3E5",

  surface: "#F3E9D7",

  border: "#D9C9AF",

  primary: "#705536",

  secondary: "#806548",

  text: "#4D3D2D",

  arabicText: "#59452F",

  translationText: "#4D3D2D",

  tafseerText: "#594936",

  muted: "#79654D",

  headerBackground: "#705536",

  headerText: "#FFF9EC",

  headerAccent: "#F0D8A5",

  headerButton: "#866A47",

  badgeBackground: "#705536",

  badgeText: "#FFF9EC",

  buttonBackground: "#EBDFC8",

  buttonText: "#705536",

  selectedBackground: "#EDE0C6",

  selectedBorder: "#93734C",

  divider: "#D9C9AF",

  overlay: "rgba(48, 36, 22, 0.48)",

  error: "#A33224",
};

// ============================================
// DARK APPEARANCE
// ============================================

// Low-light reading appearance.

const DARK_APPEARANCE: ReaderAppearanceColors = {
  background: "#111D18",

  card: "#1D2D25",

  surface: "#26392F",

  border: "#35483D",

  primary: "#A5D6B5",

  secondary: "#B4CDBC",

  text: "#E2EDE4",

  arabicText: "#E6F3E8",

  translationText: "#D7E5DA",

  tafseerText: "#D0E0D4",

  muted: "#A6BBAE",

  headerBackground: "#14251D",

  headerText: "#EDF5EE",

  headerAccent: "#E3CC97",

  headerButton: "#2B4034",

  badgeBackground: "#365D46",

  badgeText: "#F0F7F1",

  buttonBackground: "#2C4435",

  buttonText: "#BCE2C6",

  selectedBackground: "#304C3A",

  selectedBorder: "#83B894",

  divider: "#35483D",

  overlay: "rgba(0, 0, 0, 0.65)",

  error: "#FFAAA3",
};

// ============================================
// READING APPEARANCE REGISTRY
// ============================================

export const READER_APPEARANCE_COLORS: Readonly<
  Record<ReaderAppearance, Readonly<ReaderAppearanceColors>>
> = {
  light: LIGHT_APPEARANCE,

  sepia: SEPIA_APPEARANCE,

  dark: DARK_APPEARANCE,
};

// ============================================
// APPEARANCE OPTIONS
// ============================================

export type ReaderAppearanceOption = {
  id: ReaderAppearance;

  name: string;

  nameUrdu: string;

  icon: "sunny-outline" | "book-outline" | "moon-outline";
};

export const READER_APPEARANCE_OPTIONS: readonly ReaderAppearanceOption[] = [
  {
    id: "light",

    name: "Light",

    nameUrdu: "روشن",

    icon: "sunny-outline",
  },

  {
    id: "sepia",

    name: "Sepia",

    nameUrdu: "کتابی",

    icon: "book-outline",
  },

  {
    id: "dark",

    name: "Dark",

    nameUrdu: "تاریک",

    icon: "moon-outline",
  },
];

// ============================================
// GET APPEARANCE COLORS
// ============================================

export function getReaderAppearanceColors(
  appearance: ReaderAppearance,
): Readonly<ReaderAppearanceColors> {
  return (
    READER_APPEARANCE_COLORS[appearance] ??
    READER_APPEARANCE_COLORS[DEFAULT_READER_APPEARANCE]
  );
}

// ============================================
// VALIDATE APPEARANCE
// ============================================

export function isReaderAppearance(value: unknown): value is ReaderAppearance {
  return value === "light" || value === "sepia" || value === "dark";
}
