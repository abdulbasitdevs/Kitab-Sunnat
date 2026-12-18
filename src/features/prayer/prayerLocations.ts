import { getDefaultPrayerCity } from "./prayerLocationRepository";

import type { PrayerLocation, PrayerPreferences } from "./prayerTypes";

// ==========================================
// VERIFIED DEFAULT PRAYER LOCATION
// ==========================================

export const DEFAULT_PRAYER_LOCATION: PrayerLocation = getDefaultPrayerCity();

// ==========================================
// DEFAULT PRAYER CALCULATION PREFERENCES
// ==========================================

export const DEFAULT_PRAYER_PREFERENCES: PrayerPreferences = {
  location: DEFAULT_PRAYER_LOCATION,

  calculationMethod: "Karachi",

  asrCalculation: "hanafi",
};
