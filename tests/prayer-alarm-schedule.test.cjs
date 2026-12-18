const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
  buildPrayerAlarmSchedule,
} = require("../node_modules/.cache/kitab-sunnat/prayer-tests/features/prayer/prayerAlarmScheduleBuilder.js");

const {
  createDefaultPrayerAlarms,
} = require("../node_modules/.cache/kitab-sunnat/prayer-tests/features/prayer/prayerAlarmTypes.js");

const {
  DEFAULT_PRAYER_PREFERENCES,
} = require("../node_modules/.cache/kitab-sunnat/prayer-tests/features/prayer/prayerLocations.js");

const {
  calculateDailyPrayerTimes,
  getPrayerDateKey,
} = require("../node_modules/.cache/kitab-sunnat/prayer-tests/features/prayer/prayerCalculator.js");

// ==========================================
// SHARED TEST CONFIGURATION
// ==========================================

const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

const NOW = new Date("2026-12-07T00:00:00+05:00");

const PRAYER_PREFERENCES = DEFAULT_PRAYER_PREFERENCES;

const MINUTE_MS = 60_000;

function createEnabledAlarms() {
  const preferences = createDefaultPrayerAlarms();

  for (const prayer of PRAYER_NAMES) {
    preferences[prayer].enabled = true;
  }

  return preferences;
}

function build(preferences, now = NOW) {
  return buildPrayerAlarmSchedule(now, PRAYER_PREFERENCES, preferences);
}

// ==========================================
// TEST 01 — ALL ALARMS DISABLED
// ==========================================

test("All disabled alarms produce an empty schedule", () => {
  const schedule = build(createDefaultPrayerAlarms());

  assert.equal(schedule.alarms.length, 0);
});

// ==========================================
// TEST 02 — ALL FIVE ALARMS ENABLED
// ==========================================

test("All enabled alarms produce 35 entries", () => {
  const schedule = build(createEnabledAlarms());

  assert.equal(schedule.alarms.length, 35);

  for (const prayer of PRAYER_NAMES) {
    assert.equal(
      schedule.alarms.filter((alarm) => alarm.prayer === prayer).length,
      7,
    );
  }
});

// ==========================================
// TEST 03 — SINGLE PRAYER
// ==========================================

test("Only the enabled prayer is scheduled", () => {
  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;

  const schedule = build(preferences);

  assert.equal(schedule.alarms.length, 7);

  assert.ok(schedule.alarms.every((alarm) => alarm.prayer === "Fajr"));
});

// ==========================================
// TEST 04 — SELECTED WEEKDAYS
// ==========================================

test("Only selected weekdays are scheduled", () => {
  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;
  preferences.Fajr.days = [1, 5];

  const schedule = build(preferences);

  assert.equal(schedule.alarms.length, 2);

  assert.deepEqual(
    schedule.alarms.map((alarm) => alarm.day),
    [1, 5],
  );

  assert.deepEqual(
    schedule.alarms.map((alarm) => alarm.prayerDateKey),
    ["2026-12-07", "2026-12-11"],
  );
});

// ==========================================
// TEST 05 — NO SELECTED DAYS
// ==========================================

test("Enabled alarm without selected days is excluded", () => {
  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;
  preferences.Fajr.days = [];

  const schedule = build(preferences);

  assert.equal(schedule.alarms.length, 0);
});

// ==========================================
// TEST 06 — ALL REMINDER OPTIONS
// ==========================================

test("Reminder minutes are subtracted accurately", () => {
  for (const minutes of [0, 5, 10, 15, 30]) {
    const preferences = createDefaultPrayerAlarms();

    preferences.Fajr.enabled = true;
    preferences.Fajr.reminderMinutes = minutes;

    const schedule = build(preferences);

    assert.equal(schedule.alarms.length, 7);

    for (const alarm of schedule.alarms) {
      assert.equal(
        alarm.prayerTimeMs - alarm.triggerTimeMs,
        minutes * MINUTE_MS,
      );
    }
  }
});

// ==========================================
// TEST 07 — PAST AND CURRENT ALARMS
// ==========================================

test("Past and current trigger times are excluded", () => {
  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;

  const initial = build(preferences);

  const firstTrigger = initial.alarms[0].triggerTimeMs;

  for (const offset of [0, 1_000]) {
    const now = new Date(firstTrigger + offset);

    const schedule = build(preferences, now);

    assert.equal(schedule.alarms.length, 6);

    assert.ok(
      schedule.alarms.every((alarm) => alarm.triggerTimeMs > now.getTime()),
    );
  }
});

// ==========================================
// TEST 08 — UNIQUE ALARM IDS
// ==========================================

test("Every scheduled alarm has a unique ID", () => {
  const schedule = build(createEnabledAlarms());

  const ids = schedule.alarms.map((alarm) => alarm.id);

  assert.equal(new Set(ids).size, ids.length);
});

// ==========================================
// TEST 09 — STABLE ALARM IDS
// ==========================================

test("Repeated schedule generation preserves alarm IDs", () => {
  const preferences = createEnabledAlarms();

  const first = build(preferences);
  const second = build(preferences);

  assert.deepEqual(
    first.alarms.map((alarm) => alarm.id),
    second.alarms.map((alarm) => alarm.id),
  );
});

// ==========================================
// TEST 10 — CHRONOLOGICAL SORTING
// ==========================================

test("Scheduled alarms are sorted by trigger time", () => {
  const schedule = build(createEnabledAlarms());

  for (let index = 1; index < schedule.alarms.length; index++) {
    assert.ok(
      schedule.alarms[index].triggerTimeMs >=
        schedule.alarms[index - 1].triggerTimeMs,
    );
  }
});

// ==========================================
// TEST 11 — SEVEN DAY CALENDAR WINDOW
// ==========================================

test("Schedule covers seven location calendar days", () => {
  const schedule = build(createEnabledAlarms());

  assert.equal(schedule.startDateKey, "2026-12-07");

  assert.equal(schedule.endDateKey, "2026-12-13");
});

// ==========================================
// TEST 12 — LOCATION TIMEZONE BOUNDARY
// ==========================================

test("Schedule uses location date instead of UTC date", () => {
  const now = new Date("2026-12-06T20:00:00Z");

  const schedule = build(createDefaultPrayerAlarms(), now);

  assert.equal(schedule.startDateKey, "2026-12-07");

  assert.equal(schedule.timeZone, "Asia/Karachi");
});

// ==========================================
// TEST 13 — ORIGINAL PRAYER CALCULATIONS
// ==========================================

test("Alarm prayer times match the prayer calculator", () => {
  const schedule = build(createEnabledAlarms());

  for (const alarm of schedule.alarms) {
    const daily = calculateDailyPrayerTimes(
      alarm.prayerDateKey,
      PRAYER_PREFERENCES,
    );

    const prayer = daily.prayers.find((entry) => entry.name === alarm.prayer);

    assert.ok(prayer);

    assert.equal(alarm.prayerTimeMs, prayer.time.getTime());
  }
});

// ==========================================
// TEST 14 — RING DURATION SETTINGS
// ==========================================

test("Ring duration preference is preserved", () => {
  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;
  preferences.Fajr.ringDuration = 3;

  const schedule = build(preferences);

  assert.equal(schedule.alarms.length, 7);

  for (const alarm of schedule.alarms) {
    assert.equal(alarm.ringDuration, 3);
    assert.equal(alarm.sound, "default");
  }
});

// ==========================================
// TEST 15 — DISABLE SELECTED PRAYER
// ==========================================

test("Disabling one prayer preserves other alarms", () => {
  const preferences = createEnabledAlarms();

  preferences.Fajr.enabled = false;

  const schedule = build(preferences);

  assert.equal(schedule.alarms.length, 28);

  assert.ok(schedule.alarms.every((alarm) => alarm.prayer !== "Fajr"));
});

// ==========================================
// TEST 16 — LOCATION CHANGE
// ==========================================

test("Changing location recalculates alarm timings", () => {
  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;

  const original = build(preferences);

  const changedPreferences = {
    ...PRAYER_PREFERENCES,

    location: {
      id: "pk-karachi",
      city: "Karachi",
      country: "Pakistan",
      latitude: 24.8607,
      longitude: 67.0011,
      timeZone: "Asia/Karachi",
    },
  };

  const changed = buildPrayerAlarmSchedule(
    NOW,
    changedPreferences,
    preferences,
  );

  assert.equal(changed.locationId, "pk-karachi");

  assert.equal(changed.alarms.length, 7);

  assert.notEqual(
    original.alarms[0].triggerTimeMs,
    changed.alarms[0].triggerTimeMs,
  );

  assert.ok(changed.alarms.every((alarm) => alarm.locationId === "pk-karachi"));
});

// ==========================================
// TEST 17 — LOCATION PRAYER DATE
// ==========================================

test("Scheduled prayer dates match the location calendar", () => {
  const schedule = build(createEnabledAlarms());

  for (const alarm of schedule.alarms) {
    assert.equal(
      getPrayerDateKey(new Date(alarm.prayerTimeMs), alarm.timeZone),
      alarm.prayerDateKey,
    );
  }
});

// ==========================================
// TEST 18 — INVALID DATE
// ==========================================

test("Invalid generation date is rejected", () => {
  assert.throws(
    () => build(createEnabledAlarms(), new Date("invalid")),
    /Invalid alarm schedule generation time/,
  );
});

// ==========================================
// TEST 19 — PREFERENCES ARE NOT MUTATED
// ==========================================

test("Schedule builder does not mutate preferences", () => {
  const preferences = createEnabledAlarms();

  const original = structuredClone(preferences);

  build(preferences);

  assert.deepEqual(preferences, original);
});
// ==========================================
// TEST 20 — YEAR BOUNDARY
// ==========================================

test("Schedule crosses the year boundary correctly", () => {
  const schedule = build(
    createEnabledAlarms(),
    new Date("2026-12-29T00:00:00+05:00"),
  );

  assert.equal(schedule.startDateKey, "2026-12-29");
  assert.equal(schedule.endDateKey, "2027-01-04");
  assert.equal(schedule.alarms.length, 35);

  assert.ok(
    schedule.alarms.some((alarm) => alarm.prayerDateKey === "2027-01-01"),
  );
});

// ==========================================
// TEST 21 — LEAP YEAR
// ==========================================

test("Schedule includes February 29 in a leap year", () => {
  const schedule = build(
    createEnabledAlarms(),
    new Date("2028-02-26T00:00:00+05:00"),
  );

  assert.equal(schedule.startDateKey, "2028-02-26");
  assert.equal(schedule.endDateKey, "2028-03-03");
  assert.equal(schedule.alarms.length, 35);

  const leapDayAlarms = schedule.alarms.filter(
    (alarm) => alarm.prayerDateKey === "2028-02-29",
  );

  assert.equal(leapDayAlarms.length, 5);
});

// ==========================================
// TEST 22 — MONTH BOUNDARY
// ==========================================

test("Schedule crosses the month boundary correctly", () => {
  const schedule = build(
    createEnabledAlarms(),
    new Date("2027-01-29T00:00:00+05:00"),
  );

  assert.equal(schedule.startDateKey, "2027-01-29");
  assert.equal(schedule.endDateKey, "2027-02-04");
  assert.equal(schedule.alarms.length, 35);
});

// ==========================================
// TEST 23 — PASSED REMINDER BEFORE PRAYER
// ==========================================

test("Passed reminder is excluded even before prayer starts", () => {
  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;
  preferences.Fajr.reminderMinutes = 30;

  const initial = build(preferences);

  const firstAlarm = initial.alarms[0];

  const now = new Date(firstAlarm.triggerTimeMs + 60_000);

  assert.ok(now.getTime() < firstAlarm.prayerTimeMs);

  const schedule = build(preferences, now);

  assert.equal(schedule.alarms.length, 6);

  assert.ok(schedule.alarms.every((alarm) => alarm.id !== firstAlarm.id));
});

// ==========================================
// TEST 24 — SUNDAY TO MONDAY TRANSITION
// ==========================================

test("Sunday and Monday use correct weekday IDs", () => {
  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;
  preferences.Fajr.days = [7, 1];

  const schedule = build(preferences, new Date("2026-12-06T00:00:00+05:00"));

  assert.equal(schedule.alarms.length, 2);

  assert.deepEqual(
    schedule.alarms.map((alarm) => alarm.day),
    [7, 1],
  );

  assert.deepEqual(
    schedule.alarms.map((alarm) => alarm.prayerDateKey),
    ["2026-12-06", "2026-12-07"],
  );
});
// ==========================================
// INTERNATIONAL PRAYER LOCATION
// ==========================================

const NEW_YORK_PREFERENCES = {
  ...PRAYER_PREFERENCES,

  location: {
    id: "us-new-york",
    city: "New York",
    country: "United States",
    latitude: 40.7128,
    longitude: -74.006,
    timeZone: "America/New_York",
  },
};

// ==========================================
// TEST 25 — DST SPRING TRANSITION
// ==========================================

test("Schedule handles spring daylight-saving transition", () => {
  const schedule = buildPrayerAlarmSchedule(
    new Date("2027-03-12T00:00:00-05:00"),
    NEW_YORK_PREFERENCES,
    createEnabledAlarms(),
  );

  assert.equal(schedule.startDateKey, "2027-03-12");
  assert.equal(schedule.endDateKey, "2027-03-18");
  assert.equal(schedule.alarms.length, 35);

  for (const alarm of schedule.alarms) {
    assert.equal(
      getPrayerDateKey(new Date(alarm.prayerTimeMs), alarm.timeZone),
      alarm.prayerDateKey,
    );
  }
});

// ==========================================
// TEST 26 — DST AUTUMN TRANSITION
// ==========================================

test("Schedule handles autumn daylight-saving transition", () => {
  const schedule = buildPrayerAlarmSchedule(
    new Date("2027-11-05T00:00:00-04:00"),
    NEW_YORK_PREFERENCES,
    createEnabledAlarms(),
  );

  assert.equal(schedule.startDateKey, "2027-11-05");
  assert.equal(schedule.endDateKey, "2027-11-11");
  assert.equal(schedule.alarms.length, 35);

  for (const alarm of schedule.alarms) {
    assert.equal(
      getPrayerDateKey(new Date(alarm.prayerTimeMs), alarm.timeZone),
      alarm.prayerDateKey,
    );
  }

  const ids = schedule.alarms.map((alarm) => alarm.id);

  assert.equal(new Set(ids).size, ids.length);
});

// ==========================================
// TEST 27 — REMINDERS ACROSS DST
// ==========================================

test("Reminder interval remains accurate across DST", () => {
  const preferences = createEnabledAlarms();

  for (const prayer of PRAYER_NAMES) {
    preferences[prayer].reminderMinutes = 30;
  }

  for (const date of [
    "2027-03-12T00:00:00-05:00",
    "2027-11-05T00:00:00-04:00",
  ]) {
    const schedule = buildPrayerAlarmSchedule(
      new Date(date),
      NEW_YORK_PREFERENCES,
      preferences,
    );

    assert.equal(schedule.alarms.length, 35);

    for (const alarm of schedule.alarms) {
      assert.equal(alarm.prayerTimeMs - alarm.triggerTimeMs, 30 * MINUTE_MS);
    }
  }
});

// ==========================================
// TEST 28 — INTERNATIONAL LOCATION DATE
// ==========================================

test("Different locations use their own calendar dates", () => {
  const now = new Date("2026-12-07T01:00:00Z");

  const skarduSchedule = buildPrayerAlarmSchedule(
    now,
    PRAYER_PREFERENCES,
    createEnabledAlarms(),
  );

  const newYorkSchedule = buildPrayerAlarmSchedule(
    now,
    NEW_YORK_PREFERENCES,
    createEnabledAlarms(),
  );

  assert.equal(skarduSchedule.startDateKey, "2026-12-07");

  assert.equal(newYorkSchedule.startDateKey, "2026-12-06");
});
// ==========================================
// TEST 29 — CROSS-MIDNIGHT REMINDER
// ==========================================

test("Cross-midnight reminder uses the prayer's selected weekday", (t) => {
  const calculator = require("../node_modules/.cache/kitab-sunnat/prayer-tests/features/prayer/prayerCalculator.js");

  t.mock.method(calculator, "calculateDailyPrayerTimes", (dateKey) => ({
    dateKey,

    prayers: [
      {
        name: "Fajr",
        time: new Date(`${dateKey}T00:15:00+05:00`),
      },
    ],
  }));

  const preferences = createDefaultPrayerAlarms();

  preferences.Fajr.enabled = true;
  preferences.Fajr.days = [2];
  preferences.Fajr.reminderMinutes = 30;

  const schedule = build(preferences, new Date("2026-12-07T23:30:00+05:00"));

  assert.equal(schedule.alarms.length, 1);

  const alarm = schedule.alarms[0];

  assert.equal(alarm.day, 2);

  assert.equal(alarm.prayerDateKey, "2026-12-08");

  assert.equal(
    alarm.prayerTimeMs,
    new Date("2026-12-08T00:15:00+05:00").getTime(),
  );

  assert.equal(
    alarm.triggerTimeMs,
    new Date("2026-12-07T23:45:00+05:00").getTime(),
  );

  assert.equal(
    getPrayerDateKey(new Date(alarm.triggerTimeMs), alarm.timeZone),
    "2026-12-07",
  );
});
