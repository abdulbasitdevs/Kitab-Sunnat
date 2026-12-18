package expo.modules.prayeralarm

import android.app.AlarmManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class PrayerAlarmBootReceiver : BroadcastReceiver() {

    companion object {

        private const val TAG = "PrayerAlarmBootReceiver"
    }

    override fun onReceive(
        context: Context,
        intent: Intent
    ) {

        // ==========================================
        // VALIDATE SYSTEM BROADCAST
        // ==========================================

        when (intent.action) {

            Intent.ACTION_BOOT_COMPLETED,

            Intent.ACTION_MY_PACKAGE_REPLACED,

            AlarmManager
                .ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED -> {

                restoreAlarms(
                    context,
                    recoverExisting = true
                )
            }

            PrayerAlarmRenewalTrigger.ACTION_RENEW -> {

                restoreAlarms(
                    context,
                    recoverExisting = false
                )
            }

            else -> return
        }
    }

    // ==========================================
    // RESTORE PERMANENTLY SAVED ALARMS
    // ==========================================

      private fun restoreAlarms(
        context: Context,
        recoverExisting: Boolean
    ) {

        val appContext = context.applicationContext

        val pendingResult = goAsync()

        Thread {

            try {

                      PrayerAlarmSynchronizer(
                    appContext
                ).renewSchedule(
                    recoverExisting = recoverExisting
                )

            } catch (error: Exception) {

                Log.e(
                    TAG,
                    "Could not restore prayer alarms.",
                    error
                )

            } finally {

                pendingResult.finish()
            }

        }.start()
    }
}