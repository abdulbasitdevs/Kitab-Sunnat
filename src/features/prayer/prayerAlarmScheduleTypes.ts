import type {
  AlarmReminderMinutes,
  AlarmRingDuration,
  PrayerAlarmDay,
} from "./prayerAlarmTypes";

import type { PrayerName } from "./prayerTypes";

// ==========================================
// ALARM SCHEDULING CONFIGURATION
// ==========================================

export const PRAYER_ALARM_SCHEDULE_DAYS = 7;

export const PRAYER_ALARM_ID_PREFIX = "kitab-sunnat:prayer-alarm:";

// ==========================================
// SCHEDULED PRAYER ALARM
// ==========================================

export type ScheduledPrayerAlarm = {
  id: string;

  prayer: PrayerName;

  prayerDateKey: string;

  day: PrayerAlarmDay;

  locationId: string;

  timeZone: string;

  prayerTimeMs: number;

  triggerTimeMs: number;

  reminderMinutes: AlarmReminderMinutes;

  ringDuration: AlarmRingDuration;

  sound: "default";
};

// ==========================================
// COMPLETE ALARM SCHEDULE
// ==========================================

export type PrayerAlarmSchedule = {
  generatedAtMs: number;

  startDateKey: string;

  endDateKey: string;

  locationId: string;

  timeZone: string;

  alarms: ScheduledPrayerAlarm[];
};

// ==========================================
// ACTIVE ALARM SESSION
// ==========================================

export type ActivePrayerAlarm = {
  alarm: ScheduledPrayerAlarm;

  startedAtMs: number;

  stopAtMs: number;
};

// ==========================================
// ALARM ACTIONS
// ==========================================

export type PrayerAlarmAction = "dismiss" | "auto-stop";
