package expo.modules.prayeralarm

import android.content.Context
import org.json.JSONArray

internal class PrayerAlarmSynchronizer(context: Context) {

    companion object {

        private val synchronizationLock = Any()
    }

    private val appContext = context.applicationContext

    private val storage = PrayerAlarmStorage(
        appContext
    )

    private val scheduler = PrayerAlarmScheduler(
        appContext
    )

    // ==========================================
    // PARSE INCOMING ALARM SCHEDULE
    // ==========================================

    private fun parseSchedule(
        scheduleJson: String
    ): List<NativePrayerAlarm> {

        val records = JSONArray(scheduleJson)

        val alarms = List(records.length()) { index ->

            NativePrayerAlarm.fromJson(
                records.getJSONObject(index)
            )
        }

        require(
            alarms.map { it.id }.toSet().size == alarms.size
        ) {
            "Duplicate prayer alarm IDs."
        }

        require(
            alarms.map { it.locationId }.distinct().size <= 1
        ) {
            "Prayer alarm schedule contains multiple locations."
        }

        require(
            alarms.map { it.timeZone }.distinct().size <= 1
        ) {
            "Prayer alarm schedule contains multiple time zones."
        }

        return alarms.sortedBy {
            it.triggerTimeMs
        }
    }

    // ==========================================
    // REPLACE CURRENT ALARM SCHEDULE
    // ==========================================

    fun replaceSchedule(
        scheduleJson: String
    ): Int {

        val incoming = parseSchedule(
            scheduleJson
        )

        return synchronized(synchronizationLock) {

            val now = System.currentTimeMillis()

            val upcoming = incoming.filter {

                it.triggerTimeMs > now
            }

            val previous = storage.loadAll()

            val upcomingById = upcoming.associateBy {
                it.id
            }

            // Cancel removed or changed alarms.

            previous.forEach { oldAlarm ->

                val replacement =
                    upcomingById[oldAlarm.id]

                if (
                    replacement == null ||
                    replacement != oldAlarm
                ) {

                    scheduler.cancel(
                        oldAlarm.id
                    )
                }
            }

            // Permanently save the desired schedule.

            storage.replaceAll(
                upcoming
            )

            // An empty schedule requires no
            // exact alarm permission.

            if (upcoming.isEmpty()) {

                return@synchronized 0
            }

            // Verify permission before registration.

            if (!scheduler.canSchedule()) {

                throw SecurityException(
                    "Exact alarm permission is not granted."
                )
            }

            var scheduledCount = 0

            // Register upcoming alarms.

            upcoming.forEach { alarm ->

                if (
                    alarm.triggerTimeMs >
                    System.currentTimeMillis()
                ) {

                    scheduler.schedule(
                        alarm.id,
                        alarm.triggerTimeMs
                    )

                    scheduledCount++
                }
            }

            scheduledCount
        }
    }

    // ==========================================
    // APPLY PRAYER ALARM CONFIGURATION
    // ==========================================

    fun applyConfiguration(
        preferencesJson: String
    ): Int {

        return synchronized(synchronizationLock) {

            val renewalStorage =
                PrayerAlarmRenewalStorage(appContext)

            renewalStorage.save(
                preferencesJson
            )

   renewSchedule()
        }
    }

    // ==========================================
    // AUTOMATIC PRAYER ALARM RENEWAL
    // ==========================================

    fun renewSchedule(
        recoverExisting: Boolean = false
    ): Int {

        return synchronized(synchronizationLock) {

            val renewalStorage =
                PrayerAlarmRenewalStorage(appContext)

            val renewalTrigger =
                PrayerAlarmRenewalTrigger(appContext)

            val preferences = renewalStorage.load()

            if (preferences == null) {

                renewalTrigger.cancel()

                return@synchronized if (recoverExisting) {
                    restoreSchedule()
                } else {
                    0
                }
            }

            val hasEnabledAlarm =
                preferences.alarms.values.any {

                    it.enabled &&
                        it.days.isNotEmpty()
                }

            if (!hasEnabledAlarm) {

                replaceSchedule("[]")

                renewalTrigger.cancel()

                return@synchronized 0
            }

            // Register the next renewal first,
            // so a calculation failure does not
            // permanently stop future renewals.

            renewalTrigger.scheduleNext()

            if (!scheduler.canSchedule()) {

                return@synchronized 0
            }

            try {

                val schedule =
                    PrayerAlarmScheduleGenerator.generate(
                        preferences
                    )

                replaceSchedule(
                    schedule.toString()
                )

            } catch (error: Exception) {

                if (recoverExisting) {

                    try {

                        restoreSchedule()

                    } catch (restoreError: Exception) {

                        error.addSuppressed(restoreError)
                    }
                }

                throw error
            }
        }
    }

    // ==========================================
    // RESTORE SAVED PRAYER ALARMS
    // ==========================================

    fun restoreSchedule(): Int {

        return synchronized(synchronizationLock) {

            val now = System.currentTimeMillis()

            val upcoming = storage.loadAll().filter {

                it.triggerTimeMs > now
            }

            storage.replaceAll(upcoming)

            if (
                upcoming.isEmpty() ||
                !scheduler.canSchedule()
            ) {

                return@synchronized 0
            }

            var restoredCount = 0

            upcoming.forEach { alarm ->

                if (
                    alarm.triggerTimeMs >
                    System.currentTimeMillis()
                ) {

                    try {

                        scheduler.schedule(
                            alarm.id,
                            alarm.triggerTimeMs
                        )

                        restoredCount++

                    } catch (error: IllegalArgumentException) {

                        if (
                            alarm.triggerTimeMs >
                            System.currentTimeMillis()
                        ) {

                            throw error
                        }
                    }
                }
            }

            restoredCount
        }
    }

    // ==========================================
    // CANCEL ALL PRAYER ALARMS
    // ==========================================
    fun cancelAll() {

        synchronized(synchronizationLock) {

            PrayerAlarmRenewalStorage(
                appContext
            ).clear()

            PrayerAlarmRenewalTrigger(
                appContext
            ).cancel()

            storage.loadAll().forEach { alarm ->

                scheduler.cancel(
                    alarm.id
                )
            }

            storage.clear()
        }
    }
}