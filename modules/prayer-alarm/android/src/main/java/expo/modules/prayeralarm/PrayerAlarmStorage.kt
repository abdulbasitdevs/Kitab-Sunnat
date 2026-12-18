package expo.modules.prayeralarm

import android.content.Context
import android.util.AtomicFile
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileNotFoundException

// ==========================================
// NATIVE PRAYER ALARM RECORD
// ==========================================

internal data class NativePrayerAlarm(
    val id: String,
    val prayer: String,
    val prayerDateKey: String,
    val day: Int,
    val locationId: String,
    val timeZone: String,
    val prayerTimeMs: Long,
    val triggerTimeMs: Long,
    val reminderMinutes: Int,
    val ringDuration: Int,

    val sound: String
) {

    init {
        require(
            prayer in setOf(
                "Fajr",
                "Dhuhr",
                "Asr",
                "Maghrib",
                "Isha"
            )
        )

        require(
            id.startsWith("kitab-sunnat:prayer-alarm:")
        )

        require(day in 1..7)
        require(locationId.isNotBlank())
        require(timeZone.isNotBlank())
        require(prayerTimeMs > 0)
        require(triggerTimeMs > 0)
        require(reminderMinutes in setOf(0, 5, 10, 15, 30))
        require(ringDuration in 1..3)
        require(sound == "default")

        require(
            prayerTimeMs - triggerTimeMs ==
                reminderMinutes * 60_000L
        )
    }

    // ==========================================
    // SERIALIZE ALARM RECORD
    // ==========================================

    fun toJson(): JSONObject {
        return JSONObject().apply {
            put("id", id)
            put("prayer", prayer)
            put("prayerDateKey", prayerDateKey)
            put("day", day)
            put("locationId", locationId)
            put("timeZone", timeZone)
            put("prayerTimeMs", prayerTimeMs)
            put("triggerTimeMs", triggerTimeMs)
            put("reminderMinutes", reminderMinutes)
            put("ringDuration", ringDuration)
            put("sound", sound)
        }
    }

    companion object {

        // ==========================================
        // DESERIALIZE ALARM RECORD
        // ==========================================

        fun fromJson(json: JSONObject): NativePrayerAlarm {
            return NativePrayerAlarm(
                id = json.getString("id"),
                prayer = json.getString("prayer"),
                prayerDateKey = json.getString("prayerDateKey"),
                day = json.getInt("day"),
                locationId = json.getString("locationId"),
                timeZone = json.getString("timeZone"),
                prayerTimeMs = json.getLong("prayerTimeMs"),
                triggerTimeMs = json.getLong("triggerTimeMs"),
                reminderMinutes = json.getInt("reminderMinutes"),
                ringDuration = json.getInt("ringDuration"),
                sound = json.getString("sound")
            )
        }
    }
}

// ==========================================
// PERMANENT NATIVE ALARM STORAGE
// ==========================================

internal class PrayerAlarmStorage(context: Context) {

    companion object {

        private const val STORAGE_VERSION = 1

        private const val FILE_NAME =
            "prayer-alarm-schedule-v1.json"

        private val storageLock = Any()
    }

    private val storage = AtomicFile(
        File(
            context.applicationContext.noBackupFilesDir,
            FILE_NAME
        )
    )

    // ==========================================
    // READ SAVED ALARMS
    // ==========================================

    private fun readUnlocked(): List<NativePrayerAlarm> {

        val bytes = try {
            storage.readFully()
        } catch (error: FileNotFoundException) {

            if (storage.baseFile.exists()) {
                throw error
            }

            return emptyList()
        }

        val root = JSONObject(
            String(bytes, Charsets.UTF_8)
        )

        check(root.getInt("version") == STORAGE_VERSION) {
            "Unsupported prayer alarm storage version."
        }

        val records = root.getJSONArray("alarms")

        val alarms = List(records.length()) { index ->
            NativePrayerAlarm.fromJson(
                records.getJSONObject(index)
            )
        }

        check(
            alarms.map { it.id }.toSet().size == alarms.size
        ) {
            "Duplicate saved prayer alarm IDs."
        }

        return alarms.sortedBy { it.triggerTimeMs }
    }

    // ==========================================
    // WRITE COMPLETE ALARM SCHEDULE
    // ==========================================

    private fun writeUnlocked(
        alarms: List<NativePrayerAlarm>
    ) {

        require(
            alarms.map { it.id }.toSet().size == alarms.size
        ) {
            "Duplicate prayer alarm IDs."
        }

        val records = JSONArray()

        alarms.sortedBy { it.triggerTimeMs }.forEach { alarm ->
            records.put(alarm.toJson())
        }

        val root = JSONObject().apply {
            put("version", STORAGE_VERSION)
            put("alarms", records)
        }

        val bytes = root.toString()
            .toByteArray(Charsets.UTF_8)

        val stream = storage.startWrite()

        try {
            stream.write(bytes)

            storage.finishWrite(stream)

        } catch (error: Exception) {

            storage.failWrite(stream)

            throw error
        }
    }

    // ==========================================
    // LOAD ALL SAVED ALARMS
    // ==========================================

    fun loadAll(): List<NativePrayerAlarm> {
        return synchronized(storageLock) {
            readUnlocked()
        }
    }

    // ==========================================
    // FIND ALARM BY ID
    // ==========================================

    fun find(alarmId: String): NativePrayerAlarm? {
        return synchronized(storageLock) {
            readUnlocked().firstOrNull {
                it.id == alarmId
            }
        }
    }

    // ==========================================
    // REPLACE COMPLETE SCHEDULE
    // ==========================================

    fun replaceAll(alarms: List<NativePrayerAlarm>) {
        synchronized(storageLock) {
            writeUnlocked(alarms)
        }
    }

    // ==========================================
    // REMOVE SELECTED ALARM
    // ==========================================

    fun remove(alarmId: String) {
        synchronized(storageLock) {

            val current = readUnlocked()

            val remaining = current.filterNot {
                it.id == alarmId
            }

            if (remaining.size != current.size) {
                writeUnlocked(remaining)
            }
        }
    }

    // ==========================================
    // CLEAR SAVED SCHEDULE
    // ==========================================

    fun clear() {
        synchronized(storageLock) {
            writeUnlocked(emptyList())
        }
    }
}