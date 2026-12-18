import { requireOptionalNativeModule } from "expo";
import { Linking, PermissionsAndroid, Platform } from "react-native";

import type { PrayerAlarmPreferences } from "./prayerAlarmTypes";
import type { PrayerPreferences } from "./prayerTypes";

// ==========================================
// NATIVE PRAYER ALARM MODULE API
// ==========================================

type NativePrayerAlarmModule = {
  areAlarmNotificationsEnabled(): Promise<boolean>;

  canScheduleExactAlarms(): Promise<boolean>;

  requestExactAlarmPermission(): Promise<boolean>;

  applyConfiguration(preferencesJson: string): Promise<number>;

  cancelAllAlarms(): Promise<boolean>;
};

// ==========================================
// NOTIFICATION PERMISSION STATUS
// ==========================================

export type PrayerAlarmNotificationStatus =
  | "granted"
  | "denied"
  | "settings_required"
  | "unavailable";

// ==========================================
// GET ANDROID NATIVE MODULE
// ==========================================

function getNativeModule(): NativePrayerAlarmModule | null {
  if (Platform.OS !== "android") {
    return null;
  }

  return requireOptionalNativeModule<NativePrayerAlarmModule>("PrayerAlarm");
}

// ==========================================
// CHECK NATIVE MODULE AVAILABILITY
// ==========================================

export function isNativePrayerAlarmAvailable(): boolean {
  return getNativeModule() !== null;
}

// ==========================================
// REQUIRE AVAILABLE NATIVE MODULE
// ==========================================

function requirePrayerAlarmModule(): NativePrayerAlarmModule {
  const nativeModule = getNativeModule();

  if (!nativeModule) {
    throw new Error("Native prayer alarms are unavailable on this platform.");
  }

  return nativeModule;
}

// ==========================================
// CHECK ALARM NOTIFICATION PERMISSION
// ==========================================

export async function canShowNativePrayerAlarmNotifications(): Promise<boolean> {
  const nativeModule = getNativeModule();

  if (!nativeModule) {
    return false;
  }

  return nativeModule.areAlarmNotificationsEnabled();
}

// ==========================================
// REQUEST ALARM NOTIFICATION PERMISSION
// ==========================================

export async function requestNativePrayerAlarmNotificationPermission(): Promise<PrayerAlarmNotificationStatus> {
  const nativeModule = getNativeModule();

  if (!nativeModule) {
    return "unavailable";
  }

  if (await nativeModule.areAlarmNotificationsEnabled()) {
    return "granted";
  }

  // Android versions below API 33 do not
  // require runtime notification permission.

  if (Number(Platform.Version) < 33) {
    return "settings_required";
  }

  const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;

  const alreadyGranted = await PermissionsAndroid.check(permission);

  if (alreadyGranted) {
    return "settings_required";
  }

  const result = await PermissionsAndroid.request(permission);

  if (result === PermissionsAndroid.RESULTS.GRANTED) {
    const enabled = await nativeModule.areAlarmNotificationsEnabled();

    return enabled ? "granted" : "settings_required";
  }

  if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
    return "settings_required";
  }

  return "denied";
}

// ==========================================
// OPEN ANDROID APPLICATION SETTINGS
// ==========================================

export async function openNativePrayerAlarmNotificationSettings(): Promise<void> {
  requirePrayerAlarmModule();

  await Linking.openSettings();
}

// ==========================================
// CHECK EXACT ALARM PERMISSION
// ==========================================

export async function canScheduleNativePrayerAlarms(): Promise<boolean> {
  const nativeModule = getNativeModule();

  if (!nativeModule) {
    return false;
  }

  return nativeModule.canScheduleExactAlarms();
}

// ==========================================
// REQUEST EXACT ALARM PERMISSION
// ==========================================

export async function requestNativePrayerAlarmPermission(): Promise<boolean> {
  return requirePrayerAlarmModule().requestExactAlarmPermission();
}

// ==========================================
// APPLY NATIVE PRAYER ALARM PREFERENCES
// ==========================================

export async function applyNativePrayerAlarmPreferences(
  prayerPreferences: PrayerPreferences,
  alarmPreferences: PrayerAlarmPreferences,
): Promise<number> {
  const nativeModule = requirePrayerAlarmModule();

  const { location, calculationMethod, asrCalculation } = prayerPreferences;

  const alarms = Object.fromEntries(
    Object.entries(alarmPreferences).map(([prayer, rule]) => [
      prayer,
      {
        enabled: rule.enabled,
        days: [...rule.days],
        reminderMinutes: rule.reminderMinutes,
        ringDuration: rule.ringDuration,
      },
    ]),
  );

  const configuration = {
    locationId: location.id,
    latitude: location.latitude,
    longitude: location.longitude,
    timeZone: location.timeZone,
    calculationMethod,
    asrCalculation,
    alarms,
  };

  return nativeModule.applyConfiguration(JSON.stringify(configuration));
}

// ==========================================
// CANCEL ALL NATIVE PRAYER ALARMS
// ==========================================

export async function cancelNativePrayerAlarms(): Promise<void> {
  const nativeModule = requirePrayerAlarmModule();

  const cancelled = await nativeModule.cancelAllAlarms();

  if (!cancelled) {
    throw new Error("Could not cancel native prayer alarms.");
  }
}
