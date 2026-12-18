import pakistanCities from "../../data/prayer/pakistanCities.json";

import type { OfflinePrayerCity } from "./prayerTypes";

// ==========================================
// PERMANENT OFFLINE CITY DATASET
// ==========================================

const CITIES: readonly OfflinePrayerCity[] = pakistanCities;

export const DEFAULT_PRAYER_CITY_ID = "pk-skardu";

export const OFFLINE_PRAYER_CITY_COUNT = CITIES.length;

// ==========================================
// CITY ID LOOKUP INDEX
// ==========================================

const CITY_INDEX = new Map(CITIES.map((city) => [city.id, city]));

// ==========================================
// NORMALIZE SEARCH TEXT
// ==========================================

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// ==========================================
// PREPARE SEARCH INDEX
// ==========================================

const SEARCH_INDEX = CITIES.map((city) => ({
  city,

  searchableNames: [city.city, ...city.aliases].map(normalizeSearchText),
}));

// ==========================================
// GET ALL OFFLINE CITIES
// ==========================================

export function getAllPrayerCities(): readonly OfflinePrayerCity[] {
  return CITIES;
}

// ==========================================
// GET CITY BY UNIQUE ID
// ==========================================

export function getPrayerCityById(id: string): OfflinePrayerCity | null {
  return CITY_INDEX.get(id) ?? null;
}

// ==========================================
// GET DEFAULT PRAYER CITY
// ==========================================

export function getDefaultPrayerCity(): OfflinePrayerCity {
  const city = getPrayerCityById(DEFAULT_PRAYER_CITY_ID);

  if (!city) {
    throw new Error("Default prayer city is missing.");
  }

  return city;
}

// ==========================================
// SEARCH OFFLINE PRAYER CITIES
// ==========================================

export function searchPrayerCities(
  query: string,
): readonly OfflinePrayerCity[] {
  if (!query.trim()) {
    return CITIES;
  }

  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) {
    return [];
  }

  const exactMatches: OfflinePrayerCity[] = [];

  const prefixMatches: OfflinePrayerCity[] = [];

  const partialMatches: OfflinePrayerCity[] = [];

  for (const entry of SEARCH_INDEX) {
    const { city, searchableNames } = entry;

    if (searchableNames.some((name) => name === normalizedQuery)) {
      exactMatches.push(city);

      continue;
    }

    if (searchableNames.some((name) => name.startsWith(normalizedQuery))) {
      prefixMatches.push(city);

      continue;
    }

    if (searchableNames.some((name) => name.includes(normalizedQuery))) {
      partialMatches.push(city);
    }
  }

  return [...exactMatches, ...prefixMatches, ...partialMatches];
}
