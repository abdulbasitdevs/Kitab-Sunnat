import "@/global.css";

import { Platform } from "react-native";

/* ========================================
   APP BRAND COLORS
======================================== */

export const BrandColors = {
  primary: "#064E3B",
  secondary: "#235F4B",
  gold: "#D4AF37",
  lightGold: "#E1D2A2",
  background: "#F7F7F0",
  white: "#FFFFFF",
  text: "#183B30",
  muted: "#718078",
  border: "#E6E9E1",
  lightGreen: "#E5EDE2",
  softGold: "#F1EBDD",
  success: "#15803D",
  warning: "#B45309",
  error: "#DC2626",
  info: "#2563EB",
} as const;

/* ========================================
   LIGHT & DARK THEME
======================================== */

export const Colors = {
  light: {
    primary: BrandColors.primary,
    secondary: BrandColors.secondary,
    gold: BrandColors.gold,
    text: BrandColors.text,
    textSecondary: "#53665C",
    background: BrandColors.background,
    backgroundElement: BrandColors.white,
    backgroundSelected: BrandColors.lightGreen,
    border: BrandColors.border,
    card: BrandColors.white,
    muted: BrandColors.muted,
    accent: BrandColors.softGold,
    success: BrandColors.success,
    warning: BrandColors.warning,
    error: BrandColors.error,
    info: BrandColors.info,
  },

  dark: {
    primary: "#6BBF9C",
    secondary: "#235F4B",
    gold: "#E1D2A2",
    text: "#F0F5F1",
    textSecondary: "#B0C0B7",
    background: "#101A16",
    backgroundElement: "#192720",
    backgroundSelected: "#254337",
    border: "#30463B",
    card: "#192720",
    muted: "#A0B3A8",
    accent: "#332D20",
    success: "#86EFAC",
    warning: "#FCD34D",
    error: "#FCA5A5",
    info: "#93C5FD",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export type ThemeMode = "light" | "dark";

/* ========================================
   SYSTEM FONTS
======================================== */

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },

  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },

  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

/* ========================================
   FONT SIZES
======================================== */

export const FontSizes = {
  xs: 11,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  title: 26,
  heading: 30,
  arabicTitle: 23,
  arabicAyah: 30,
  urduTranslation: 20,
  englishTranslation: 16,
} as const;

/* ========================================
   FONT WEIGHTS
======================================== */

export const FontWeights = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
} as const;

/* ========================================
   SPACING
======================================== */

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,

  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/* ========================================
   BORDER RADIUS
======================================== */

export const BorderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

/* ========================================
   ICON SIZES
======================================== */

export const IconSizes = {
  xs: 14,
  sm: 18,
  md: 24,
  lg: 28,
  xl: 36,
  xxl: 48,
} as const;

/* ========================================
   LAYOUT SETTINGS
======================================== */

export const BottomTabInset =
  Platform.select({
    ios: 50,
    android: 80,
  }) ?? 0;

export const MaxContentWidth = 800;

export const Layout = {
  screenPadding: 16,
  compactPadding: 12,
  maxMobileWidth: 600,
  maxContentWidth: MaxContentWidth,
  minTouchSize: 44,
} as const;
export const AppFonts = {
  quran: "AmiriQuran_400Regular",
  urdu: "NotoNastaliqUrdu_400Regular",
};
