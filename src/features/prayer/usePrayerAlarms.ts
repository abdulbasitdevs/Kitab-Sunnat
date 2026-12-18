import { useEffect, useRef, useState } from "react";

import {
  createDefaultPrayerAlarm,
  createDefaultPrayerAlarms,
  type PrayerAlarmPreference,
  type PrayerAlarmPreferences,
} from "./prayerAlarmTypes";

import {
  loadPrayerAlarmPreferences,
  savePrayerAlarmPreferences,
} from "./prayerAlarmStorage";

import type { PrayerName } from "./prayerTypes";

// ==========================================
// PRAYER ALARM PREFERENCES HOOK
// ==========================================

export function usePrayerAlarms() {
  const [preferences, setPreferences] = useState<PrayerAlarmPreferences>(
    createDefaultPrayerAlarms,
  );

  const [ready, setReady] = useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const current = useRef<PrayerAlarmPreferences>(createDefaultPrayerAlarms());

  const mounted = useRef(false);

  const savingRef = useRef(false);

  // ==========================================
  // LOAD SAVED ALARM PREFERENCES
  // ==========================================

  useEffect(() => {
    let active = true;

    mounted.current = true;

    loadPrayerAlarmPreferences()
      .then((saved) => {
        if (!active) return;

        current.current = saved;

        setPreferences(saved);

        setReady(true);
      })
      .catch(() => {
        if (!active) return;

        setError("Could not load alarm settings. Reopen the screen to retry.");
      });

    return () => {
      active = false;

      mounted.current = false;
    };
  }, []);

  // ==========================================
  // SAVE SELECTED PRAYER ALARM
  // ==========================================

  async function saveAlarm(
    prayer: PrayerName,
    preference: PrayerAlarmPreference,
  ): Promise<boolean> {
    if (!ready || savingRef.current) {
      return false;
    }

    if (preference.enabled && preference.days.length === 0) {
      setError("Please select at least one day.");

      return false;
    }

    const next: PrayerAlarmPreferences = {
      ...current.current,

      [prayer]: {
        ...preference,

        days: [...new Set(preference.days)].sort((a, b) => a - b),
      },
    };

    savingRef.current = true;

    setSaving(true);

    setError("");

    try {
      await savePrayerAlarmPreferences(next);

      current.current = next;

      if (mounted.current) {
        setPreferences(next);
      }

      return true;
    } catch {
      if (mounted.current) {
        setError("Could not save alarm settings.");
      }

      return false;
    } finally {
      savingRef.current = false;

      if (mounted.current) {
        setSaving(false);
      }
    }
  }

  // ==========================================
  // DISABLE SELECTED PRAYER ALARM
  // ==========================================

  async function disableAlarm(prayer: PrayerName): Promise<boolean> {
    return saveAlarm(prayer, {
      ...current.current[prayer],

      enabled: false,
    });
  }

  // ==========================================
  // RESET SELECTED PRAYER TO DEFAULT
  // ==========================================

  async function resetAlarm(prayer: PrayerName): Promise<boolean> {
    return saveAlarm(prayer, createDefaultPrayerAlarm());
  }

  // ==========================================
  // PUBLIC HOOK API
  // ==========================================

  return {
    preferences,

    ready,

    saving,

    error,

    saveAlarm,

    disableAlarm,

    resetAlarm,
  };
}
