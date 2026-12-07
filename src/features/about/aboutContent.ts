// ==========================================
// APPLICATION INFORMATION
// ==========================================

export const APP_INFORMATION = {
  name: "Kitab o Sunnat",

  urduName: "کتاب و سنت",

  tagline: "Quran, Sunnah aur Hidayat aik hi jagah",

  category: "Islamic Education",

  architecture: "Offline-first",

  description:
    "Kitab o Sunnat is an offline-first Islamic application dedicated to making the Holy Quran, authentic Sunnah and reliable Islamic knowledge accessible to everyone, anytime and anywhere.",

  mission:
    "To bring authentic Islamic teachings closer to every Muslim through a simple, accessible and reliable digital platform.",

  supportedPlatforms: ["Android", "iOS", "Web"],
} as const;

// ==========================================
// DEVELOPER INFORMATION
// ==========================================

export const DEVELOPER_INFORMATION = {
  name: "Abdul Basit Balghari",

  urduName: "عبدالباسط بلغاری",

  initials: "AB",

  role: "Application Developer",

  credit: "Designed & Developed by",

  description:
    "Developed with dedication to spreading Islamic knowledge and making it accessible without barriers.",

  dedication: "A humble effort for the sake of Allah",
} as const;

// ==========================================
// APPLICATION VALUES
// ==========================================

export const APP_VALUES = [
  {
    id: "offline-first",

    title: "Offline-first",

    description: "Access without internet",

    icon: "cloud-offline-outline",
  },

  {
    id: "source-references",

    title: "Source References",

    description: "Transparent attribution",

    icon: "book-outline",
  },

  {
    id: "multi-platform",

    title: "Multi-platform",

    description: "Android, iOS & Web",

    icon: "phone-portrait-outline",
  },

  {
    id: "privacy-focused",

    title: "Privacy-focused",

    description: "Local preferences",

    icon: "shield-checkmark-outline",
  },
] as const;

// ==========================================
// DUA AND ACKNOWLEDGEMENT
// ==========================================

export const ABOUT_DUA = {
  arabic: "جزاکم اللہ خیراً",

  title: "Remember us in your duas",

  description:
    "May Allah accept this humble effort and make it a source of beneficial knowledge and ongoing charity. Ameen.",
} as const;
