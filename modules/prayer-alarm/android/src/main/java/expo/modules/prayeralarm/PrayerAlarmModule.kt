package expo.modules.prayeralarm

import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import android.app.NotificationManager

class PrayerAlarmModule : Module() {

    override fun definition() = ModuleDefinition {

Name("PrayerAlarm")

// ==========================================
// CHECK ALARM NOTIFICATION AVAILABILITY
// ==========================================

AsyncFunction("areAlarmNotificationsEnabled") {

    val context = appContext.reactContext
        ?: throw IllegalStateException(
            "Android context is unavailable."
        )

    val manager = context.getSystemService(
        Context.NOTIFICATION_SERVICE
    ) as NotificationManager

    val appNotificationsEnabled =
        manager.areNotificationsEnabled()

    val channelEnabled =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {

            val channel = manager.getNotificationChannel(
                PrayerAlarmService.CHANNEL_ID
            )

            channel?.importance !=
                NotificationManager.IMPORTANCE_NONE

        } else {

            true
        }

    appNotificationsEnabled && channelEnabled
}

AsyncFunction("canScheduleExactAlarms") {
            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Android context is unavailable."
                )

            val alarmManager = context.getSystemService(
                Context.ALARM_SERVICE
            ) as AlarmManager

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                alarmManager.canScheduleExactAlarms()
              } else {
                true
            }
        }

        // ==========================================
        // REQUEST EXACT ALARM PERMISSION
        // ==========================================

        AsyncFunction("requestExactAlarmPermission") {
            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Android context is unavailable."
                )

            val alarmManager = context.getSystemService(
                Context.ALARM_SERVICE
            ) as AlarmManager

            if (
                Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
                alarmManager.canScheduleExactAlarms()
            ) {
                true
            } else {
                val activity = appContext.currentActivity
                    ?: throw IllegalStateException(
                        "Android activity is unavailable."
                    )

                val intent = Intent(
                    Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    Uri.parse("package:${context.packageName}")
                )

                activity.startActivity(intent)

                false
            }
        }.runOnQueue(Queues.MAIN)

        // ==========================================
        // SYNCHRONIZE PRAYER ALARM SCHEDULE
        // ==========================================

        AsyncFunction("syncSchedule") {
            scheduleJson: String ->

            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Android context is unavailable."
                )

            PrayerAlarmSynchronizer(
                context
            ).replaceSchedule(
                scheduleJson
            )
        }

          // ==========================================
        // APPLY PRAYER ALARM CONFIGURATION
        // ==========================================

        AsyncFunction("applyConfiguration") {
            preferencesJson: String ->

            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Android context is unavailable."
                )

            PrayerAlarmSynchronizer(
                context
            ).applyConfiguration(
                preferencesJson
            )
        }

        // ==========================================
        // CANCEL ALL PRAYER ALARMS
        // ==========================================

        AsyncFunction("cancelAllAlarms") {

            val context = appContext.reactContext
                ?: throw IllegalStateException(
                    "Android context is unavailable."
                )

            PrayerAlarmSynchronizer(
                context
            ).cancelAll()

            true
        }
    }
}