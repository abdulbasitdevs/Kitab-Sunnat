import { mkdirSync, writeFileSync } from "node:fs";

// ==========================================
// DETERMINISTIC TEST ENVIRONMENT
// ==========================================

process.env.TZ = "UTC";

const { calculateDailyPrayerTimes } =
  await import("../src/features/prayer/prayerCalculator.ts");

// ==========================================
// SAMPLE TEST LOCATIONS
// ==========================================

const locations = [
  {
    id: "skardu",
    city: "Skardu",
    country: "Pakistan",
    latitude: 35.2971,
    longitude: 75.6333,
    timeZone: "Asia/Karachi",
  },
  {
    id: "islamabad",
    city: "Islamabad",
    country: "Pakistan",
    latitude: 33.6844,
    longitude: 73.0479,
    timeZone: "Asia/Karachi",
  },
  {
    id: "karachi",
    city: "Karachi",
    country: "Pakistan",
    latitude: 24.8607,
    longitude: 67.0011,
    timeZone: "Asia/Karachi",
  },
  {
    id: "london",
    city: "London",
    country: "United Kingdom",
    latitude: 51.5074,
    longitude: -0.1278,
    timeZone: "Europe/London",
  },
  {
    id: "new-york",
    city: "New York",
    country: "United States",
    latitude: 40.7128,
    longitude: -74.006,
    timeZone: "America/New_York",
  },
];

// ==========================================
// SUPPORTED CALCULATION METHODS
// ==========================================

const methods = [
  "Karachi",
  "MuslimWorldLeague",
  "Egyptian",
  "UmmAlQura",
  "NorthAmerica",
];

const asrMethods = ["hanafi", "standard"];

// ==========================================
// SEASONAL TEST DATES
// ==========================================

const dates = ["2027-01-15", "2027-04-15", "2027-07-15", "2027-10-15"];

// ==========================================
// GENERATE REFERENCE PRAYER TIMINGS
// ==========================================

const rows = [];

for (const location of locations) {
  for (const dateKey of dates) {
    for (const calculationMethod of methods) {
      for (const asrCalculation of asrMethods) {
        const result = calculateDailyPrayerTimes(dateKey, {
          location,
          calculationMethod,
          asrCalculation,
        });

        rows.push(
          [
            location.id,
            location.latitude,
            location.longitude,
            location.timeZone,
            dateKey,
            calculationMethod,
            asrCalculation,
            result.fajr.getTime(),
            result.dhuhr.getTime(),
            result.asr.getTime(),
            result.maghrib.getTime(),
            result.isha.getTime(),
          ].join("\t"),
        );
      }
    }
  }
}

// ==========================================
// SAVE NATIVE TEST FIXTURE
// ==========================================

const outputDirectory = new URL(
  "../modules/prayer-alarm/android/src/test/resources/",
  import.meta.url,
);

mkdirSync(outputDirectory, {
  recursive: true,
});

const outputFile = new URL("prayer-calculation-cases.tsv", outputDirectory);

const header = [
  "locationId",
  "latitude",
  "longitude",
  "timeZone",
  "dateKey",
  "calculationMethod",
  "asrCalculation",
  "Fajr",
  "Dhuhr",
  "Asr",
  "Maghrib",
  "Isha",
].join("\t");

writeFileSync(outputFile, [header, ...rows].join("\n") + "\n", "utf8");

// ==========================================
// VERIFICATION SUMMARY
// ==========================================

console.log("Prayer calculation fixtures generated.");

console.log(`Locations: ${locations.length}`);

console.log(`Calculation methods: ${methods.length}`);

console.log(`Asr methods: ${asrMethods.length}`);

console.log(`Dates: ${dates.length}`);

console.log(`Daily test cases: ${rows.length}`);

console.log(`Individual prayer timings: ${rows.length * 5}`);
