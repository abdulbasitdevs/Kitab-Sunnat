package expo.modules.prayeralarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log

class PrayerAlarmReceiver : BroadcastReceiver() {

    companion object {

        private const val TAG = "PrayerAlarmReceiver"

        private const val ALARM_ID_PREFIX =
            "kitab-sunnat:prayer-alarm:"

        private const val SERVICE_CLASS =
            "expo.modules.prayeralarm.PrayerAlarmService"

        const val ACTION_START_ALARM =
            "expo.modules.prayeralarm.START_ALARM"
    }

    override fun onReceive(
        context: Context,
        intent: Intent
    ) {

        // ==========================================
        // VALIDATE ALARM ACTION
        // ==========================================

        if (
            intent.action !=
            PrayerAlarmScheduler.ACTION_TRIGGER
        ) {
            return
        }

        // ==========================================
        // VALIDATE ALARM ID
        // ==========================================

        val alarmId = intent.getStringExtra(
            PrayerAlarmScheduler.EXTRA_ALARM_ID
        ) ?: return

        if (!alarmId.startsWith(ALARM_ID_PREFIX)) {
            return
        }

        // ==========================================
        // VALIDATE SCHEDULED TRIGGER TIME
        // ==========================================

        val triggerTimeMs = intent.getLongExtra(
            PrayerAlarmScheduler.EXTRA_TRIGGER_TIME,
            -1L
        )

        if (triggerTimeMs <= 0L) {
            return
        }

        // ==========================================
        // PREPARE ALARM SERVICE
        // ==========================================

        val serviceIntent = Intent(
            ACTION_START_ALARM
        ).apply {

            setClassName(context, SERVICE_CLASS)

            putExtra(
                PrayerAlarmScheduler.EXTRA_ALARM_ID,
                alarmId
            )

            putExtra(
                PrayerAlarmScheduler.EXTRA_TRIGGER_TIME,
                triggerTimeMs
            )
        }

        // ==========================================
        // START NATIVE ALARM SERVICE
        // ==========================================

        try {

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {

                context.startForegroundService(
                    serviceIntent
                )

            } else {

                context.startService(serviceIntent)
            }

        } catch (error: SecurityException) {

            Log.e(
                TAG,
                "Alarm service permission denied.",
                error
            )

        } catch (error: IllegalStateException) {

            Log.e(
                TAG,
                "Could not start prayer alarm service.",
                error
            )
        }
    }
}