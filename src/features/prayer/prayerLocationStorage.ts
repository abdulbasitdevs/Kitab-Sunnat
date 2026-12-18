import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  getDefaultPrayerCity,
  getPrayerCityById,
} from "./prayerLocationRepository";

import type { OfflinePrayerCity } from "./prayerTypes";

// ==========================================
// PERMANENT LOCATION STORAGE KEY
// ==========================================

const STORAGE_KEY = "kitab-sunnat:prayer-location:v1";

// ==========================================
// SERIALIZED STORAGE WRITES
// ==========================================

let pendingWrite: Promise<void> = Promise.resolve();

// ==========================================
// LOAD SAVED PRAYER LOCATION
// ==========================================

export async function loadPrayerLocation(): Promise<OfflinePrayerCity> {
  await pendingWrite;

  const savedCityId = await AsyncStorage.getItem(STORAGE_KEY);

  // First-time application launch.

  if (savedCityId === null) {
    return getDefaultPrayerCity();
  }

  // Resolve the saved city from the
  // current offline dataset.

  const city = getPrayerCityById(savedCityId);

  if (!city) {
    throw new Error(
      "Saved prayer location is not available in the offline dataset.",
    );
  }

  return city;
}

// ==========================================
// SAVE SELECTED PRAYER LOCATION
// ==========================================

export async function savePrayerLocation(cityId: string): Promise<void> {
  const city = getPrayerCityById(cityId);

  if (!city) {
    throw new Error("Cannot save an unknown prayer location.");
  }

  const write = pendingWrite.then(() =>
    AsyncStorage.setItem(STORAGE_KEY, city.id),
  );

  pendingWrite = write.catch(() => {});

  await write;
}

// ==========================================
// RESET LOCATION TO DEFAULT
// ==========================================

export async function resetPrayerLocation(): Promise<OfflinePrayerCity> {
  const defaultCity = getDefaultPrayerCity();

  await savePrayerLocation(defaultCity.id);

  return defaultCity;
}
