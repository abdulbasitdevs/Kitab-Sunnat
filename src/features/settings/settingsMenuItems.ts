import type Ionicons from "@expo/vector-icons/Ionicons";

import type { ComponentProps } from "react";

type SettingsIconName = ComponentProps<typeof Ionicons>["name"];

// ==========================================
// SETTINGS CATEGORY IDENTIFIERS
// ==========================================

export type SettingsCategoryId =
  | "general"
  | "quran"
  | "hadith"
  | "prayer"
  | "notifications"
  | "data-storage";

// ==========================================
// SETTINGS CATEGORY TYPE
// ==========================================

export type SettingsMenuItem = {
  id: SettingsCategoryId;

  title: string;

  urduTitle: string;

  description: string;

  icon: SettingsIconName;
};

// ==========================================
// SETTINGS MENU CONFIGURATION
// ==========================================

export const SETTINGS_MENU_ITEMS: readonly SettingsMenuItem[] = [
  {
    id: "general",

    title: "General Settings",

    urduTitle: "عمومی ترتیبات",

    description: "Language, appearance, date & time",

    icon: "settings-outline",
  },

  {
    id: "quran",

    title: "Quran Settings",

    urduTitle: "قرآن کی ترتیبات",

    description: "Reading mode, translation, Tafseer & audio",

    icon: "book-outline",
  },

  {
    id: "hadith",

    title: "Hadith Settings",

    urduTitle: "حدیث کی ترتیبات",

    description: "Reading preferences & font sizes",

    icon: "library-outline",
  },

  {
    id: "prayer",

    title: "Prayer Settings",

    urduTitle: "نماز کی ترتیبات",

    description: "Location, calculation method & Adhan",

    icon: "time-outline",
  },

  {
    id: "notifications",

    title: "Notifications",

    urduTitle: "اطلاعات",

    description: "Daily guidance & reading reminders",

    icon: "notifications-outline",
  },

  {
    id: "data-storage",

    title: "Data & Storage",

    urduTitle: "ڈیٹا اور اسٹوریج",

    description: "Downloads, storage & backup",

    icon: "server-outline",
  },
];
