package expo.modules.prayeralarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build

internal class PrayerAlarmScheduler(context: Context) {

    private val appContext = context.applicationContext

    private val alarmManager =
        appContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    companion object {

        const val ACTION_TRIGGER =
            "expo.modules.prayeralarm.TRIGGER"

const val EXTRA_ALARM_ID = "alarm_id"

const val EXTRA_TRIGGER_TIME = "trigger_time_ms"

        private const val RECEIVER_CLASS =
            "expo.modules.prayeralarm.PrayerAlarmReceiver"

        private const val ALARM_ID_PREFIX =
            "kitab-sunnat:prayer-alarm:"
    }

    // ==========================================
    // CHECK EXACT ALARM PERMISSION
    // ==========================================

    fun canSchedule(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            alarmManager.canScheduleExactAlarms()
        } else {
            true
        }
    }

    // ==========================================
    // CREATE UNIQUE ALARM INTENT
    // ==========================================

    private fun createAlarmIntent(alarmId: String): Intent {
        return Intent(ACTION_TRIGGER).apply {

            setClassName(appContext, RECEIVER_CLASS)

            data = Uri.Builder()
                .scheme("kitab-sunnat")
                .authority("prayer-alarm")
                .appendPath(alarmId)
                .build()

            putExtra(EXTRA_ALARM_ID, alarmId)
        }
    }

    // ==========================================
    // CREATE ALARM DETAILS INTENT
    // ==========================================

    private fun createShowIntent(): PendingIntent {

        val launchIntent = appContext.packageManager
            .getLaunchIntentForPackage(appContext.packageName)
            ?: throw IllegalStateException(
                "Application launch activity is unavailable."
            )

        return PendingIntent.getActivity(
            appContext,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or
                PendingIntent.FLAG_IMMUTABLE
        )
    }

    // ==========================================
    // SCHEDULE EXACT PRAYER ALARM
    // ==========================================

    fun schedule(alarmId: String, triggerTimeMs: Long) {

        require(alarmId.startsWith(ALARM_ID_PREFIX)) {
            "Invalid prayer alarm ID."
        }

        require(triggerTimeMs > System.currentTimeMillis()) {
            "Alarm trigger time must be in the future."
        }

        if (!canSchedule()) {
            throw SecurityException(
                "Exact alarm permission is not granted."
            )
        }

 val alarmIntent = createAlarmIntent(alarmId).apply {
    putExtra(EXTRA_TRIGGER_TIME, triggerTimeMs)
}

val operation = PendingIntent.getBroadcast(
    appContext,
    0,
    alarmIntent,
    PendingIntent.FLAG_UPDATE_CURRENT or
        PendingIntent.FLAG_IMMUTABLE
)

        val alarmClockInfo = AlarmManager.AlarmClockInfo(
            triggerTimeMs,
            createShowIntent()
        )

        alarmManager.setAlarmClock(
            alarmClockInfo,
            operation
        )
    }

    // ==========================================
    // CANCEL EXISTING PRAYER ALARM
    // ==========================================

    fun cancel(alarmId: String) {

        val operation = PendingIntent.getBroadcast(
            appContext,
            0,
            createAlarmIntent(alarmId),
            PendingIntent.FLAG_NO_CREATE or
                PendingIntent.FLAG_IMMUTABLE
        ) ?: return

        alarmManager.cancel(operation)

        operation.cancel()
    }
}