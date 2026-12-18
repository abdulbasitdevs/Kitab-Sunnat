package expo.modules.prayeralarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.SystemClock

internal class PrayerAlarmRenewalTrigger(context: Context) {

    companion object {

        const val ACTION_RENEW =
            "expo.modules.prayeralarm.RENEW_SCHEDULE"

        private const val REQUEST_CODE = 4612

        private const val RENEWAL_INTERVAL_MS =
            24L * 60L * 60L * 1000L
    }

    private val appContext = context.applicationContext

    private val alarmManager =
        appContext.getSystemService(
            Context.ALARM_SERVICE
        ) as AlarmManager

    // ==========================================
    // CREATE RENEWAL INTENT
    // ==========================================

    private fun createIntent(): Intent {

        return Intent(
            appContext,
            PrayerAlarmBootReceiver::class.java
        ).apply {

            action = ACTION_RENEW
        }
    }

    // ==========================================
    // SCHEDULE NEXT AUTOMATIC RENEWAL
    // ==========================================

    fun scheduleNext() {

        val operation = PendingIntent.getBroadcast(
            appContext,
            REQUEST_CODE,
            createIntent(),
            PendingIntent.FLAG_UPDATE_CURRENT or
                PendingIntent.FLAG_IMMUTABLE
        )

        val triggerTime =
            SystemClock.elapsedRealtime() +
                RENEWAL_INTERVAL_MS

        alarmManager.setAndAllowWhileIdle(
            AlarmManager.ELAPSED_REALTIME_WAKEUP,
            triggerTime,
            operation
        )
    }

    // ==========================================
    // CANCEL AUTOMATIC RENEWAL
    // ==========================================

    fun cancel() {

        val operation = PendingIntent.getBroadcast(
            appContext,
            REQUEST_CODE,
            createIntent(),
            PendingIntent.FLAG_NO_CREATE or
                PendingIntent.FLAG_IMMUTABLE
        ) ?: return

        alarmManager.cancel(operation)

        operation.cancel()
    }
}