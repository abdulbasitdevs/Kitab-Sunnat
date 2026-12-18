import {
  calculateDailyPrayerTimes,
  getPrayerDateKey,
  shiftPrayerDate,
} from "./prayerCalculator";

import {
  PRAYER_ALARM_ID_PREFIX,
  PRAYER_ALARM_SCHEDULE_DAYS,
  type PrayerAlarmSchedule,
  type ScheduledPrayerAlarm,
} from "./prayerAlarmScheduleTypes";

import type {
  PrayerAlarmDay,
  PrayerAlarmPreferences,
} from "./prayerAlarmTypes";

import type { PrayerName, PrayerPreferences } from "./prayerTypes";

// ==========================================
// TIME CONSTANTS
// ==========================================

const MINUTE_MS = 60_000;

// ==========================================
// GET PRAYER CALENDAR DAY
// MONDAY = 1, SUNDAY = 7
// ==========================================

function getPrayerAlarmDay(dateKey: string): PrayerAlarmDay {
  const date = new Date(`${dateKey}T12:00:00Z`);

  const day = date.getUTCDay();

  return (day === 0 ? 7 : day) as PrayerAlarmDay;
}

// ==========================================
// CREATE UNIQUE ALARM ID
// ==========================================

function createPrayerAlarmId(prayer: PrayerName, dateKey: string): string {
  return PRAYER_ALARM_ID_PREFIX + `${prayer.toLowerCase()}:${dateKey}`;
}

// ==========================================
// BUILD UPCOMING PRAYER ALARM SCHEDULE
// ==========================================

export function buildPrayerAlarmSchedule(
  now: Date,
  prayerPreferences: PrayerPreferences,
  alarmPreferences: PrayerAlarmPreferences,
): PrayerAlarmSchedule {
  const nowMs = now.getTime();

  if (!Number.isFinite(nowMs)) {
    throw new Error("Invalid alarm schedule generation time.");
  }

  const { location } = prayerPreferences;

  const startDateKey = getPrayerDateKey(now, location.timeZone);

  const endDateKey = shiftPrayerDate(
    startDateKey,
    PRAYER_ALARM_SCHEDULE_DAYS - 1,
  );

  const alarms: ScheduledPrayerAlarm[] = [];

  const schedule: PrayerAlarmSchedule = {
    generatedAtMs: nowMs,

    startDateKey,

    endDateKey,

    locationId: location.id,

    timeZone: location.timeZone,

    alarms,
  };

  // ==========================================
  // CHECK IF ANY ALARM IS ENABLED
  // ==========================================

  const hasEnabledAlarm = Object.values(alarmPreferences).some(
    (preference) => preference.enabled && preference.days.length > 0,
  );

  if (!hasEnabledAlarm) {
    return schedule;
  }

  // ==========================================
  // CALCULATE NEXT SEVEN CALENDAR DAYS
  // ==========================================

  for (let offset = 0; offset < PRAYER_ALARM_SCHEDULE_DAYS; offset++) {
    const dateKey = shiftPrayerDate(startDateKey, offset);

    const day = getPrayerAlarmDay(dateKey);

    // Check whether any prayer alarm
    // is enabled for this particular day.

    const hasAlarmForDay = Object.values(alarmPreferences).some(
      (preference) => preference.enabled && preference.days.includes(day),
    );

    if (!hasAlarmForDay) {
      continue;
    }

    // Reuse the existing prayer calculator.

    const dailyPrayerTimes = calculateDailyPrayerTimes(
      dateKey,
      prayerPreferences,
    );

    // ========================================
    // PROCESS EACH PRAYER
    // ========================================

    for (const prayer of dailyPrayerTimes.prayers) {
      const preference = alarmPreferences[prayer.name];

      // Skip disabled alarms.

      if (!preference.enabled) {
        continue;
      }

      // Skip unselected days.

      if (!preference.days.includes(day)) {
        continue;
      }

      const prayerTimeMs = prayer.time.getTime();

      const triggerTimeMs =
        prayerTimeMs - preference.reminderMinutes * MINUTE_MS;

      // Skip alarms whose trigger time
      // has already passed.

      if (triggerTimeMs <= nowMs) {
        continue;
      }

      // ======================================
      // CREATE SCHEDULED ALARM
      // ======================================

      alarms.push({
        id: createPrayerAlarmId(prayer.name, dateKey),

        prayer: prayer.name,

        prayerDateKey: dateKey,

        day,

        locationId: location.id,

        timeZone: location.timeZone,

        prayerTimeMs,

        triggerTimeMs,

        reminderMinutes: preference.reminderMinutes,

        ringDuration: preference.ringDuration,

        sound: preference.sound,
      });
    }
  }

  // ==========================================
  // SORT ALARMS BY ACTUAL TRIGGER TIME
  // ==========================================

  alarms.sort((first, second) => first.triggerTimeMs - second.triggerTimeMs);

  return schedule;
}
