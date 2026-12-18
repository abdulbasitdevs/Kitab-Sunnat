import { useEffect, useState } from "react";
import { AppState } from "react-native";

import {
  applyNativePrayerAlarmPreferences,
  canScheduleNativePrayerAlarms,
  canShowNativePrayerAlarmNotifications,
  isNativePrayerAlarmAvailable,
} from "./prayerAlarmNative";

import type { PrayerAlarmPreferences } from "./prayerAlarmTypes";
import type { PrayerPreferences } from "./prayerTypes";

// ==========================================
// NATIVE SYNCHRONIZATION STATUS
// ==========================================

export type PrayerAlarmSyncStatus =
  | "idle"
  | "unavailable"
  | "syncing"
  | "disabled"
  | "permission_required"
  | "synced"
  | "error";

export type PrayerAlarmSyncState = {
  status: PrayerAlarmSyncStatus;
  scheduledCount: number;
  notificationsEnabled: boolean | null;
  error: string;
};

// ==========================================
// DEFAULT SYNCHRONIZATION STATE
// ==========================================

const INITIAL_STATE: PrayerAlarmSyncState = {
  status: "idle",
  scheduledCount: 0,
  notificationsEnabled: null,
  error: "",
};

// ==========================================
// SERIAL NATIVE SYNCHRONIZATION QUEUE
// ==========================================

let synchronizationQueue: Promise<void> = Promise.resolve();

function enqueueSynchronization(work: () => Promise<void>): Promise<void> {
  const task = synchronizationQueue.then(work);

  synchronizationQueue = task.catch(() => undefined);

  return task;
}

// ==========================================
// NATIVE PRAYER ALARM SYNCHRONIZATION HOOK
// ==========================================

export function useNativePrayerAlarmSync(
  prayerPreferences: PrayerPreferences,
  alarmPreferences: PrayerAlarmPreferences,
  ready: boolean,
  activationEnabled = false,
) {
  const [state, setState] = useState<PrayerAlarmSyncState>(INITIAL_STATE);

  useEffect(() => {
    let active = true;
    let revision = 0;

    if (!ready || !activationEnabled) {
      void Promise.resolve().then(() => {
        if (active) {
          setState(INITIAL_STATE);
        }
      });

      return () => {
        active = false;
      };
    }

    if (!isNativePrayerAlarmAvailable()) {
      void Promise.resolve().then(() => {
        if (active) {
          setState({
            ...INITIAL_STATE,
            status: "unavailable",
          });
        }
      });

      return () => {
        active = false;
      };
    }

    // ========================================
    // SYNCHRONIZE CURRENT PREFERENCES
    // ========================================

    function synchronize() {
      const currentRevision = ++revision;

      function isCurrent() {
        return active && currentRevision === revision;
      }

      void Promise.resolve().then(() => {
        if (!isCurrent()) return;

        setState({
          ...INITIAL_STATE,
          status: "syncing",
        });

        void enqueueSynchronization(async () => {
          if (!isCurrent()) return;

          try {
            const hasEnabledAlarm = Object.values(alarmPreferences).some(
              (alarm) => alarm.enabled && alarm.days.length > 0,
            );

            const scheduledCount = await applyNativePrayerAlarmPreferences(
              prayerPreferences,
              alarmPreferences,
            );

            if (!isCurrent()) return;

            const [exactPermission, notificationsEnabled] = await Promise.all([
              canScheduleNativePrayerAlarms(),
              canShowNativePrayerAlarmNotifications(),
            ]);

            if (!isCurrent()) return;

            const status: PrayerAlarmSyncStatus = !hasEnabledAlarm
              ? "disabled"
              : !exactPermission
                ? "permission_required"
                : "synced";

            setState({
              status,
              scheduledCount,
              notificationsEnabled,
              error: "",
            });
          } catch (error) {
            if (!isCurrent()) return;

            setState({
              ...INITIAL_STATE,
              status: "error",
              error:
                error instanceof Error
                  ? error.message
                  : "Could not synchronize prayer alarms.",
            });
          }
        });
      });
    }

    // ========================================
    // INITIAL SYNCHRONIZATION
    // ========================================

    synchronize();

    // ========================================
    // RECHECK AFTER RETURNING FROM SETTINGS
    // ========================================

    let previousAppState = AppState.currentState;

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      const returnedToForeground =
        previousAppState !== "active" && nextAppState === "active";

      previousAppState = nextAppState;

      if (returnedToForeground) {
        synchronize();
      }
    });

    // ========================================
    // CLEANUP
    // ========================================

    return () => {
      active = false;

      revision++;

      subscription.remove();
    };
  }, [prayerPreferences, alarmPreferences, ready, activationEnabled]);

  return !ready || !activationEnabled ? INITIAL_STATE : state;
}
