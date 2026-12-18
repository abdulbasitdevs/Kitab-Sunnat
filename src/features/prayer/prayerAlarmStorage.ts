import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  createDefaultPrayerAlarm,
  createDefaultPrayerAlarms,
  type PrayerAlarmDay,
  type PrayerAlarmPreference,
  type PrayerAlarmPreferences,
} from "./prayerAlarmTypes";

// ==========================================
// STORAGE CONFIGURATION
// ==========================================

const STORAGE_KEY = "kitab-sunnat:prayer-alarms:v1";

let pendingWrite: Promise<void> = Promise.resolve();

// ==========================================
// VALIDATE SAVED ALARM SETTINGS
// ==========================================

function normalizePrayerAlarm(value: unknown): PrayerAlarmPreference {
  const defaults = createDefaultPrayerAlarm();

  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return defaults;
  }

  const data = value as Record<string, unknown>;

  const days = Array.isArray(data.days)
    ? [
        ...new Set(
          data.days.filter(
            (day): day is PrayerAlarmDay =>
              typeof day === "number" &&
              Number.isInteger(day) &&
              day >= 1 &&
              day <= 7,
          ),
        ),
      ].sort((a, b) => a - b)
    : defaults.days;

  return {
    enabled: data.enabled === true && days.length > 0,

    days,

    reminderMinutes:
      data.reminderMinutes === 0 ||
      data.reminderMinutes === 5 ||
      data.reminderMinutes === 10 ||
      data.reminderMinutes === 15 ||
      data.reminderMinutes === 30
        ? data.reminderMinutes
        : defaults.reminderMinutes,

    ringDuration:
      data.ringDuration === 1 ||
      data.ringDuration === 2 ||
      data.ringDuration === 3
        ? data.ringDuration
        : defaults.ringDuration,

    sound: "default",
  };
}

// ==========================================
// LOAD ALL PRAYER ALARM SETTINGS
// ==========================================

export async function loadPrayerAlarmPreferences(): Promise<PrayerAlarmPreferences> {
  await pendingWrite;

  const raw = await AsyncStorage.getItem(STORAGE_KEY);

  if (raw === null) {
    return createDefaultPrayerAlarms();
  }

  const parsed: unknown = JSON.parse(raw);

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Invalid prayer alarm preferences.");
  }

  const data = parsed as Record<string, unknown>;

  return {
    Fajr: normalizePrayerAlarm(data.Fajr),

    Dhuhr: normalizePrayerAlarm(data.Dhuhr),

    Asr: normalizePrayerAlarm(data.Asr),

    Maghrib: normalizePrayerAlarm(data.Maghrib),

    Isha: normalizePrayerAlarm(data.Isha),
  };
}

// ==========================================
// SAVE ALL PRAYER ALARM SETTINGS
// ==========================================

export async function savePrayerAlarmPreferences(
  preferences: PrayerAlarmPreferences,
): Promise<void> {
  const serialized = JSON.stringify(preferences);

  const write = pendingWrite.then(() =>
    AsyncStorage.setItem(STORAGE_KEY, serialized),
  );

  pendingWrite = write.catch(() => {});

  return write;
}
