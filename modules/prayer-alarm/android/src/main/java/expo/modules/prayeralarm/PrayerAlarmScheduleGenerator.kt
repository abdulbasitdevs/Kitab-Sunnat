package expo.modules.prayeralarm

import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId
import java.util.Locale

internal object PrayerAlarmScheduleGenerator {

    private const val SCHEDULE_DAYS = 7

    private const val MINUTE_MS = 60_000L

    private const val ALARM_ID_PREFIX =
        "kitab-sunnat:prayer-alarm:"

    // ==========================================
    // GENERATE UPCOMING PRAYER ALARMS
    // ==========================================

    fun generate(
        preferences: NativePrayerRenewalPreferences,
        nowMs: Long = System.currentTimeMillis()
    ): JSONArray {

        val alarms = mutableListOf<JSONObject>()

        // ==========================================
        // CHECK ENABLED PRAYER ALARMS
        // ==========================================

        val hasEnabledAlarm =
            preferences.alarms.values.any {

                it.enabled && it.days.isNotEmpty()
            }

        if (!hasEnabledAlarm) {

            return JSONArray()
        }

        // ==========================================
        // GET SELECTED LOCATION DATE
        // ==========================================

        val zoneId = ZoneId.of(
            preferences.timeZone
        )

        val startDate = Instant
            .ofEpochMilli(nowMs)
            .atZone(zoneId)
            .toLocalDate()

        // ==========================================
        // CALCULATE SEVEN CALENDAR DAYS
        // ==========================================

        for (offset in 0 until SCHEDULE_DAYS) {

            val date = startDate.plusDays(
                offset.toLong()
            )

            val dateKey = date.toString()

            val day = date.dayOfWeek.value

            // Find enabled prayers for this day.

            val enabledRules =
                preferences.alarms.filterValues {

                    it.enabled &&
                        day in it.days
                }

            if (enabledRules.isEmpty()) {

                continue
            }

            // ======================================
            // CALCULATE DAILY PRAYER TIMES
            // ======================================

            val prayerTimes =
                PrayerAlarmCalculator.calculate(

                    dateKey = dateKey,

                    latitude = preferences.latitude,

                    longitude = preferences.longitude,

                    calculationMethod =
                        preferences.calculationMethod,

                    asrCalculation =
                        preferences.asrCalculation
                )

            // ======================================
            // GENERATE INDIVIDUAL ALARMS
            // ======================================

            enabledRules.forEach { (prayer, rule) ->

                val prayerTimeMs =
                    prayerTimes.getValue(prayer)

                val triggerTimeMs =
                    prayerTimeMs -
                        rule.reminderMinutes * MINUTE_MS

                if (triggerTimeMs <= nowMs) {

                    return@forEach
                }

                val alarmId =
                    ALARM_ID_PREFIX +
                        prayer.lowercase(Locale.ROOT) +
                        ":" +
                        dateKey

                val alarm = JSONObject().apply {

                    put("id", alarmId)

                    put("prayer", prayer)

                    put("prayerDateKey", dateKey)

                    put("day", day)

                    put(
                        "locationId",
                        preferences.locationId
                    )

                    put(
                        "timeZone",
                        preferences.timeZone
                    )

                    put(
                        "prayerTimeMs",
                        prayerTimeMs
                    )

                    put(
                        "triggerTimeMs",
                        triggerTimeMs
                    )

                    put(
                        "reminderMinutes",
                        rule.reminderMinutes
                    )

                    put(
                        "ringDuration",
                        rule.ringDuration
                    )

                    put("sound", "default")
                }

                alarms.add(alarm)
            }
        }

        // ==========================================
        // SORT AND RETURN COMPLETE SCHEDULE
        // ==========================================

        val result = JSONArray()

        alarms.sortedBy {

            it.getLong("triggerTimeMs")

        }.forEach {

            result.put(it)
        }

        return result
    }
}