import type { PrayerName } from "./prayerTypes";

// ==========================================
// ALARM SETTINGS TYPES
// ==========================================

export type PrayerAlarmDay = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type AlarmRingDuration = 1 | 2 | 3;

export type AlarmReminderMinutes = 0 | 5 | 10 | 15 | 30;

// ==========================================
// PRAYER ALARM PREFERENCES
// ==========================================

export type PrayerAlarmPreference = {
  enabled: boolean;

  days: PrayerAlarmDay[];

  reminderMinutes: AlarmReminderMinutes;

  ringDuration: AlarmRingDuration;

  sound: "default";
};

// ==========================================
// ALL FIVE PRAYER ALARMS
// ==========================================

export type PrayerAlarmPreferences = Record<PrayerName, PrayerAlarmPreference>;

// ==========================================
// WEEK DAYS
// ==========================================

export const PRAYER_ALARM_DAYS: readonly {
  id: PrayerAlarmDay;
  label: string;
  name: string;
}[] = [
  { id: 1, label: "Mon", name: "Monday" },
  { id: 2, label: "Tue", name: "Tuesday" },
  { id: 3, label: "Wed", name: "Wednesday" },
  { id: 4, label: "Thu", name: "Thursday" },
  { id: 5, label: "Fri", name: "Friday" },
  { id: 6, label: "Sat", name: "Saturday" },
  { id: 7, label: "Sun", name: "Sunday" },
];

// ==========================================
// DEFAULT SINGLE PRAYER ALARM
// ==========================================

export function createDefaultPrayerAlarm(): PrayerAlarmPreference {
  return {
    enabled: false,

    days: [1, 2, 3, 4, 5, 6, 7],

    reminderMinutes: 0,

    ringDuration: 1,

    sound: "default",
  };
}
// ==========================================
// DEFAULT ALL PRAYER ALARMS
// ==========================================

export function createDefaultPrayerAlarms(): PrayerAlarmPreferences {
  return {
    Fajr: createDefaultPrayerAlarm(),

    Dhuhr: createDefaultPrayerAlarm(),

    Asr: createDefaultPrayerAlarm(),

    Maghrib: createDefaultPrayerAlarm(),

    Isha: createDefaultPrayerAlarm(),
  };
}
