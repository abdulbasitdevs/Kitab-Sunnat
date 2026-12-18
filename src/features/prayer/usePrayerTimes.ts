import { useMemo } from "react";

import {
  calculateDailyPrayerTimes,
  getPrayerDateKey,
  getUpcomingPrayer,
  isPrayerDaytime,
  shiftPrayerDate,
} from "./prayerCalculator";

import { DEFAULT_PRAYER_PREFERENCES } from "./prayerLocations";

import type { PrayerPreferences } from "./prayerTypes";

// ==========================================
// REUSABLE PRAYER TIMES HOOK
// ==========================================

export function usePrayerTimes(
  currentTime: Date,
  preferences: PrayerPreferences = DEFAULT_PRAYER_PREFERENCES,
  locationReady = true,
) {
  const { location } = preferences;

  const dateKey = getPrayerDateKey(currentTime, location.timeZone);

  // ==========================================
  // CALCULATE DAILY SCHEDULE
  // ==========================================

  const schedule = useMemo(() => {
    // Do not calculate or display prayer times
    // until the saved location is available.

    if (!locationReady) {
      return {
        today: null,
        tomorrow: null,
        error: null,
      };
    }

    try {
      const today = calculateDailyPrayerTimes(dateKey, preferences);

      const tomorrow = calculateDailyPrayerTimes(
        shiftPrayerDate(dateKey, 1),
        preferences,
      );

      return {
        today,
        tomorrow,
        error: null,
      };
    } catch {
      return {
        today: null,
        tomorrow: null,
        error: "Prayer times could not be calculated.",
      };
    }
  }, [dateKey, preferences, locationReady]);

  // ==========================================
  // CALCULATE UPCOMING PRAYER
  // ==========================================

  const upcomingPrayer =
    schedule.today && schedule.tomorrow
      ? getUpcomingPrayer(currentTime, schedule.today, schedule.tomorrow)
      : null;

  // ==========================================
  // ACTUAL DAY AND NIGHT
  // ==========================================

  const isDaytime = schedule.today
    ? isPrayerDaytime(currentTime, schedule.today)
    : null;

  // ==========================================
  // RETURN PRAYER INFORMATION
  // ==========================================

  return {
    location,

    dateKey,

    preferences,

    today: schedule.today,

    tomorrow: schedule.tomorrow,

    upcomingPrayer,

    isDaytime,

    error: schedule.error,
  };
}
