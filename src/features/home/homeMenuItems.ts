import type Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";

type MenuIconName = ComponentProps<typeof Ionicons>["name"];
// ==========================================
// HOME MENU ITEM IDENTIFIERS
// ==========================================

export type HomeMenuItemId =
  | "settings"
  | "offline-content"
  | "content-sources"
  | "faqs"
  | "user-guide"
  | "feedback-support"
  | "report-error"
  | "about-app"
  | "privacy-policy"
  | "terms-of-use"
  | "rate-app"
  | "share-app"
  | "check-updates";

// ==========================================
// MENU ITEM TYPES
// ==========================================

export type HomeMenuItem = {
  id: HomeMenuItemId;
  title: string;
  urduTitle: string;
  icon: MenuIconName;
};

export type HomeMenuSection = {
  id: string;
  title: string;
  items: readonly HomeMenuItem[];
};

// ==========================================
// HOME MENU CONFIGURATION
// ==========================================

export const HOME_MENU_SECTIONS: readonly HomeMenuSection[] = [
  // ========================================
  // GENERAL
  // ========================================

  {
    id: "general",
    title: "GENERAL",

    items: [
      {
        id: "settings",
        title: "Settings",
        urduTitle: "ترتیبات",
        icon: "settings-outline",
      },

      {
        id: "offline-content",
        title: "Offline Content",
        urduTitle: "آف لائن مواد",
        icon: "download-outline",
      },

      {
        id: "content-sources",
        title: "Content Sources",
        urduTitle: "مصادر و مراجع",
        icon: "book-outline",
      },
    ],
  },

  // ========================================
  // HELP & SUPPORT
  // ========================================

  {
    id: "help-support",
    title: "HELP & SUPPORT",

    items: [
      {
        id: "faqs",
        title: "FAQs",
        urduTitle: "عام سوالات",
        icon: "help-circle-outline",
      },

      {
        id: "user-guide",
        title: "User Guide",
        urduTitle: "رہنمائی",
        icon: "reader-outline",
      },

      {
        id: "feedback-support",
        title: "Feedback & Support",
        urduTitle: "رابطہ و تجاویز",
        icon: "chatbubble-ellipses-outline",
      },

      {
        id: "report-error",
        title: "Report an Error",
        urduTitle: "غلطی کی نشاندہی",
        icon: "flag-outline",
      },
    ],
  },

  // ========================================
  // ABOUT & SHARE
  // ========================================

  {
    id: "about-share",
    title: "ABOUT & SHARE",

    items: [
      {
        id: "about-app",
        title: "About App",
        urduTitle: "تعارف",
        icon: "information-circle-outline",
      },

      {
        id: "privacy-policy",
        title: "Privacy Policy",
        urduTitle: "رازداری کی پالیسی",
        icon: "shield-checkmark-outline",
      },

      {
        id: "terms-of-use",
        title: "Terms of Use",
        urduTitle: "شرائط استعمال",
        icon: "document-text-outline",
      },

      {
        id: "rate-app",
        title: "Rate App",
        urduTitle: "درجہ بندی",
        icon: "star-outline",
      },

      {
        id: "share-app",
        title: "Share App",
        urduTitle: "شیئر کریں",
        icon: "share-social-outline",
      },

      {
        id: "check-updates",
        title: "Check for Updates",
        urduTitle: "نئی اپڈیٹ",
        icon: "refresh-circle-outline",
      },
    ],
  },
];
