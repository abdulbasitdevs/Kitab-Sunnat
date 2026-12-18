export type PrayerName = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

export type PrayerLocation = {
  id: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
};
// ==========================================
// OFFLINE PRAYER CITY
// ==========================================

export type OfflinePrayerCity = PrayerLocation & {
  geonameId: number;
  region: string;
  aliases: readonly string[];
};
export type PrayerCalculationMethod =
  | "Karachi"
  | "MuslimWorldLeague"
  | "Egyptian"
  | "UmmAlQura"
  | "NorthAmerica";

export type AsrCalculation = "hanafi" | "standard";

export type PrayerPreferences = {
  location: PrayerLocation;
  calculationMethod: PrayerCalculationMethod;
  asrCalculation: AsrCalculation;
};

export type PrayerEntry = {
  name: PrayerName;
  time: Date;
};

export type DailyPrayerTimes = {
  dateKey: string;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  sunset: Date;
  maghrib: Date;
  isha: Date;
  prayers: readonly PrayerEntry[];
};
