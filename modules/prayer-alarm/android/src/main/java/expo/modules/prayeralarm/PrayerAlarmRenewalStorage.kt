package expo.modules.prayeralarm

import android.content.Context
import android.util.AtomicFile
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileNotFoundException
import java.util.TimeZone

// ==========================================
// NATIVE PRAYER ALARM RULE
// ==========================================

internal data class NativePrayerAlarmRule(
    val enabled: Boolean,
    val days: Set<Int>,
    val reminderMinutes: Int,
    val ringDuration: Int
)

// ==========================================
// NATIVE RENEWAL PREFERENCES
// ==========================================

internal data class NativePrayerRenewalPreferences(
    val locationId: String,
    val latitude: Double,
    val longitude: Double,
    val timeZone: String,
    val calculationMethod: String,
    val asrCalculation: String,
    val alarms: Map<String, NativePrayerAlarmRule>
)

// ==========================================
// PERMANENT RENEWAL STORAGE
// ==========================================

internal class PrayerAlarmRenewalStorage(context: Context) {

    companion object {

        private const val STORAGE_VERSION = 1

        private const val FILE_NAME =
            "prayer-alarm-renewal-v1.json"

        private val storageLock = Any()

        private val PRAYER_NAMES = listOf(
            "Fajr",
            "Dhuhr",
            "Asr",
            "Maghrib",
            "Isha"
        )

        private val CALCULATION_METHODS = setOf(
            "Karachi",
            "MuslimWorldLeague",
            "Egyptian",
            "UmmAlQura",
            "NorthAmerica"
        )
    }

    private val storage = AtomicFile(
        File(
            context.applicationContext.noBackupFilesDir,
            FILE_NAME
        )
    )

    // ==========================================
    // VALIDATE AND PARSE PREFERENCES
    // ==========================================

    private fun parse(
        json: JSONObject
    ): NativePrayerRenewalPreferences {

        val locationId = json.getString("locationId")

        val latitude = json.getDouble("latitude")

        val longitude = json.getDouble("longitude")

        val timeZone = json.getString("timeZone")

        val calculationMethod =
            json.getString("calculationMethod")

        val asrCalculation =
            json.getString("asrCalculation")

        require(locationId.isNotBlank())

        require(latitude in -90.0..90.0)

        require(longitude in -180.0..180.0)

        require(
            timeZone in TimeZone.getAvailableIDs()
        ) {
            "Invalid prayer location timezone."
        }

        require(
            calculationMethod in CALCULATION_METHODS
        ) {
            "Invalid prayer calculation method."
        }

        require(
            asrCalculation in setOf("hanafi", "standard")
        ) {
            "Invalid Asr calculation method."
        }

        val alarmData = json.getJSONObject("alarms")

        val alarms = PRAYER_NAMES.associateWith { prayer ->

            val rule = alarmData.getJSONObject(prayer)

            val enabled = rule.getBoolean("enabled")

            val savedDays = rule.getJSONArray("days")

            val days = (0 until savedDays.length())
                .map { savedDays.getInt(it) }
                .toSet()

            val reminderMinutes =
                rule.getInt("reminderMinutes")

            val ringDuration =
                rule.getInt("ringDuration")

            require(days.all { it in 1..7 })

            require(!enabled || days.isNotEmpty())

            require(
                reminderMinutes in setOf(0, 5, 10, 15, 30)
            )

            require(ringDuration in 1..3)

            NativePrayerAlarmRule(
                enabled = enabled,
                days = days,
                reminderMinutes = reminderMinutes,
                ringDuration = ringDuration
            )
        }

        return NativePrayerRenewalPreferences(
            locationId = locationId,
            latitude = latitude,
            longitude = longitude,
            timeZone = timeZone,
            calculationMethod = calculationMethod,
            asrCalculation = asrCalculation,
            alarms = alarms
        )
    }

    // ==========================================
    // SERIALIZE VALIDATED PREFERENCES
    // ==========================================

    private fun serialize(
        preferences: NativePrayerRenewalPreferences
    ): JSONObject {

        val alarms = JSONObject()

        preferences.alarms.forEach { (prayer, rule) ->

            val days = JSONArray()

            rule.days.sorted().forEach {
                days.put(it)
            }

            alarms.put(
                prayer,
                JSONObject().apply {
                    put("enabled", rule.enabled)
                    put("days", days)
                    put("reminderMinutes", rule.reminderMinutes)
                    put("ringDuration", rule.ringDuration)
                }
            )
        }

        return JSONObject().apply {

            put("version", STORAGE_VERSION)

            put("locationId", preferences.locationId)

            put("latitude", preferences.latitude)

            put("longitude", preferences.longitude)

            put("timeZone", preferences.timeZone)

            put(
                "calculationMethod",
                preferences.calculationMethod
            )

            put("asrCalculation", preferences.asrCalculation)

            put("alarms", alarms)
        }
    }

    // ==========================================
    // LOAD SAVED RENEWAL PREFERENCES
    // ==========================================

    fun load(): NativePrayerRenewalPreferences? {

        return synchronized(storageLock) {

            val bytes = try {

                storage.readFully()

            } catch (error: FileNotFoundException) {

                if (storage.baseFile.exists()) {
                    throw error
                }

                return@synchronized null
            }

            val json = JSONObject(
                String(bytes, Charsets.UTF_8)
            )

            check(
                json.getInt("version") == STORAGE_VERSION
            ) {
                "Unsupported renewal preferences version."
            }

            parse(json)
        }
    }

    // ==========================================
    // SAVE RENEWAL PREFERENCES
    // ==========================================

    fun save(preferencesJson: String) {

        val preferences = parse(
            JSONObject(preferencesJson)
        )

        val bytes = serialize(preferences)
            .toString()
            .toByteArray(Charsets.UTF_8)

        synchronized(storageLock) {

            val stream = storage.startWrite()

            try {

                stream.write(bytes)

                storage.finishWrite(stream)

            } catch (error: Exception) {

                storage.failWrite(stream)

                throw error
            }
        }
    }

    // ==========================================
    // CLEAR RENEWAL PREFERENCES
    // ==========================================

    fun clear() {

        synchronized(storageLock) {

            storage.delete()
        }
    }
}