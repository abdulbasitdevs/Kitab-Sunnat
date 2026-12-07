import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";

import type {
  DailyPrayerTimes,
  PrayerEntry,
  PrayerPreferences,
} from "./prayerTypes";

// ==========================================
// LOCATION DATE
// ==========================================

export function getPrayerDateKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    calendar: "gregory",
    numberingSystem: "latn",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Unable to determine prayer date.");
  }

  return `${year}-${month}-${day}`;
}

// ==========================================
// CALENDAR DATE OFFSET
// ==========================================

export function shiftPrayerDate(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day + days, 12));

  return date.toISOString().slice(0, 10);
}

// ==========================================
// CALCULATE DAILY PRAYER TIMES
// ==========================================

export function calculateDailyPrayerTimes(
  dateKey: string,
  preferences: PrayerPreferences,
): DailyPrayerTimes {
  const { location, calculationMethod, asrCalculation } = preferences;

  const [year, month, day] = dateKey.split("-").map(Number);

  const calculationDate = new Date(year, month - 1, day, 12);

  const coordinates = new Coordinates(location.latitude, location.longitude);

  const parameters = CalculationMethod[calculationMethod]();

  parameters.madhab =
    asrCalculation === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;

  const result = new PrayerTimes(coordinates, calculationDate, parameters);

  const prayers: readonly PrayerEntry[] = [
    { name: "Fajr", time: result.fajr },
    { name: "Dhuhr", time: result.dhuhr },
    { name: "Asr", time: result.asr },
    { name: "Maghrib", time: result.maghrib },
    { name: "Isha", time: result.isha },
  ];

  const calculatedTimes = [
    result.fajr,
    result.sunrise,
    result.dhuhr,
    result.asr,
    result.sunset,
    result.maghrib,
    result.isha,
  ];

  if (calculatedTimes.some((time) => !Number.isFinite(time.getTime()))) {
    throw new Error("Prayer times could not be calculated.");
  }

  return {
    dateKey,
    fajr: result.fajr,
    sunrise: result.sunrise,
    dhuhr: result.dhuhr,
    asr: result.asr,
    sunset: result.sunset,
    maghrib: result.maghrib,
    isha: result.isha,
    prayers,
  };
}

// ==========================================
// UPCOMING PRAYER
// ==========================================

export function getUpcomingPrayer(
  now: Date,
  today: DailyPrayerTimes,
  tomorrow: DailyPrayerTimes,
): PrayerEntry {
  const upcoming = today.prayers.find(
    (prayer) => prayer.time.getTime() > now.getTime(),
  );

  if (upcoming) {
    return upcoming;
  }

  return {
    name: "Fajr",
    time: tomorrow.fajr,
  };
}
// ==========================================
// CURRENT PRAYER FOR HOME SCREEN HIGHLIGHT
// ==========================================

export function getCurrentPrayer(
  now: Date,
  today: DailyPrayerTimes,
): PrayerEntry | null {
  const currentTime = now.getTime();

  if (currentTime < today.fajr.getTime()) {
    return null;
  }

  for (let i = today.prayers.length - 1; i >= 0; i--) {
    const prayer = today.prayers[i];

    if (currentTime >= prayer.time.getTime()) {
      return prayer;
    }
  }

  return null;
}
// ==========================================
// DAY AND NIGHT DETECTION
// ==========================================

export function isPrayerDaytime(now: Date, today: DailyPrayerTimes): boolean {
  const currentTime = now.getTime();

  return (
    currentTime >= today.sunrise.getTime() &&
    currentTime < today.sunset.getTime()
  );
}

// ==========================================
// FORMAT PRAYER TIME
// ==========================================

export function formatPrayerTime(time: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
    .format(time)
    .toUpperCase();
}
