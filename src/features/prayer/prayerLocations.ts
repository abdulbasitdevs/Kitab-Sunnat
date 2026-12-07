import type { PrayerLocation, PrayerPreferences } from "./prayerTypes";
export const DEFAULT_PRAYER_LOCATION: PrayerLocation = {
  id: "pk-skardu",
  city: "Skardu",
  country: "Pakistan",
  latitude: 35.2971,
  longitude: 75.6333,
  timeZone: "Asia/Karachi",
};

export const DEFAULT_PRAYER_PREFERENCES: PrayerPreferences = {
  location: DEFAULT_PRAYER_LOCATION,
  calculationMethod: "Karachi",
  asrCalculation: "hanafi",
};
