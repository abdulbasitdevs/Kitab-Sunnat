import { useEffect, useRef, useState } from "react";

import {
  getDefaultPrayerCity,
  getPrayerCityById,
} from "./prayerLocationRepository";

import {
  loadPrayerLocation,
  savePrayerLocation,
} from "./prayerLocationStorage";

import type { OfflinePrayerCity } from "./prayerTypes";

// ==========================================
// REUSABLE PRAYER LOCATION HOOK
// ==========================================

export function usePrayerLocation() {
  const [location, setLocation] = useState<OfflinePrayerCity | null>(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const mounted = useRef(false);

  const savingRef = useRef(false);

  // ==========================================
  // LOAD SAVED LOCATION
  // ==========================================

  useEffect(() => {
    let active = true;

    mounted.current = true;

    loadPrayerLocation()
      .then((savedLocation) => {
        if (!active) return;

        setLocation(savedLocation);

        setError("");
      })
      .catch(() => {
        if (!active) return;

        setLocation(null);

        setError(
          "Could not load your saved location. Please select your city again.",
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;

      mounted.current = false;
    };
  }, []);

  // ==========================================
  // SAVE NEW LOCATION
  // ==========================================

  async function changeLocation(cityId: string): Promise<boolean> {
    if (loading || savingRef.current) {
      return false;
    }

    const city = getPrayerCityById(cityId);

    if (!city) {
      setError("This city is not available in the offline city list.");

      return false;
    }

    savingRef.current = true;

    setSaving(true);

    setError("");

    try {
      await savePrayerLocation(city.id);

      if (mounted.current) {
        setLocation(city);
      }

      return true;
    } catch {
      if (mounted.current) {
        setError("Could not save your location. Please try again.");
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
  // RESET LOCATION TO DEFAULT
  // ==========================================

  async function resetLocation(): Promise<boolean> {
    const defaultCity = getDefaultPrayerCity();

    return changeLocation(defaultCity.id);
  }

  // ==========================================
  // PUBLIC HOOK API
  // ==========================================

  return {
    location,

    ready: !loading && location !== null,

    loading,

    saving,

    error,

    changeLocation,

    resetLocation,
  };
}
