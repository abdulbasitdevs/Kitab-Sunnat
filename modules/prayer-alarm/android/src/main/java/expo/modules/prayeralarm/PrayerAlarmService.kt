package expo.modules.prayeralarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import java.util.concurrent.Executors

class PrayerAlarmService : Service() {

    companion object {

        private const val TAG = "PrayerAlarmService"

    internal const val CHANNEL_ID =
    "kitab_sunnat_prayer_alarm"

        private const val NOTIFICATION_ID = 4607

        const val ACTION_DISMISS =
            "expo.modules.prayeralarm.DISMISS"
    }

    private val handler = Handler(
        Looper.getMainLooper()
    )

    private val executor =
        Executors.newSingleThreadExecutor()

    private var player: MediaPlayer? = null

    private var activeAlarm: NativePrayerAlarm? = null

    private var stopTask: Runnable? = null

    private var pendingLookups = 0

    private var foregroundStarted = false

    private var destroyed = false

    private val acceptedAlarms = mutableSetOf<String>()

    private val notificationManager: NotificationManager
        get() = getSystemService(
            NOTIFICATION_SERVICE
        ) as NotificationManager

    // ==========================================
    // SERVICE INITIALIZATION
    // ==========================================

    override fun onCreate() {
        super.onCreate()

        createNotificationChannel()
    }

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }

    // ==========================================
    // HANDLE SERVICE ACTIONS
    // ==========================================

    override fun onStartCommand(
        intent: Intent?,
        flags: Int,
        startId: Int
    ): Int {

        when (intent?.action) {

            PrayerAlarmReceiver.ACTION_START_ALARM -> {

                if (!foregroundStarted) {

                    showForeground(
                        buildNotification(null)
                    )
                }

                val alarmId = intent.getStringExtra(
                    PrayerAlarmScheduler.EXTRA_ALARM_ID
                )

                val triggerTime = intent.getLongExtra(
                    PrayerAlarmScheduler.EXTRA_TRIGGER_TIME,
                    -1L
                )

                if (alarmId == null || triggerTime <= 0L) {

                    stopIfIdle()

                    return START_NOT_STICKY
                }

                loadAndStartAlarm(
                    alarmId,
                    triggerTime
                )
            }

            ACTION_DISMISS -> {

                val alarmId = intent.getStringExtra(
                    PrayerAlarmScheduler.EXTRA_ALARM_ID
                )

                val triggerTime = intent.getLongExtra(
                    PrayerAlarmScheduler.EXTRA_TRIGGER_TIME,
                    -1L
                )

                val current = activeAlarm

                if (
                    current != null &&
                    current.id == alarmId &&
                    current.triggerTimeMs == triggerTime
                ) {

                    finishAlarm()

                } else {

                    stopIfIdle()
                }
            }

            else -> stopIfIdle()
        }

        return START_NOT_STICKY
    }

    // ==========================================
    // LOAD AND VALIDATE SAVED ALARM
    // ==========================================

    private fun loadAndStartAlarm(
        alarmId: String,
        triggerTime: Long
    ) {

        pendingLookups++

        executor.execute {

            val alarm = try {

                PrayerAlarmStorage(
                    applicationContext
                ).find(alarmId)

            } catch (error: Exception) {

                Log.e(
                    TAG,
                    "Could not load saved prayer alarm.",
                    error
                )

                null
            }

            handler.post {

                if (!destroyed) {

                    pendingLookups--

                    if (
                        alarm != null &&
                        alarm.triggerTimeMs == triggerTime &&
                        triggerTime <= System.currentTimeMillis()
                    ) {

                        val key = "${alarm.id}:$triggerTime"

                        if (acceptedAlarms.add(key)) {

                            startAlarm(alarm)
                        }
                    }

                    stopIfIdle()
                }
            }
        }
    }

    // ==========================================
    // START ALARM SOUND
    // ==========================================

    private fun startAlarm(alarm: NativePrayerAlarm) {

        releasePlayback()

        activeAlarm = alarm

        showForeground(
            buildNotification(alarm)
        )

        val durationMs =
            alarm.ringDuration * 60_000L

        stopTask = Runnable {
            finishAlarm()
        }.also {

            handler.postDelayed(
                it,
                durationMs
            )
        }

        try {

            val soundUri =
                RingtoneManager.getActualDefaultRingtoneUri(
                    this,
                    RingtoneManager.TYPE_ALARM
                ) ?: RingtoneManager.getDefaultUri(
                    RingtoneManager.TYPE_RINGTONE
                )

            val mediaPlayer = MediaPlayer()

            player = mediaPlayer

            mediaPlayer.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(
                        AudioAttributes.USAGE_ALARM
                    )
                    .setContentType(
                        AudioAttributes.CONTENT_TYPE_SONIFICATION
                    )
                    .build()
            )

            mediaPlayer.setWakeMode(
                applicationContext,
                PowerManager.PARTIAL_WAKE_LOCK
            )

            mediaPlayer.setDataSource(
                applicationContext,
                soundUri
            )

            mediaPlayer.isLooping = true

            mediaPlayer.setOnPreparedListener {

                if (player === it) {

                    try {

                        it.start()

                    } catch (error: Exception) {

                        Log.e(
                            TAG,
                            "Could not start alarm sound.",
                            error
                        )

                        finishAlarm()
                    }
                }
            }

            mediaPlayer.setOnErrorListener {
                failedPlayer, what, extra ->

                Log.e(
                    TAG,
                    "Alarm playback error: $what / $extra"
                )

                if (player === failedPlayer) {

                    finishAlarm()
                }

                true
            }

            mediaPlayer.prepareAsync()

        } catch (error: Exception) {

            Log.e(
                TAG,
                "Could not prepare alarm sound.",
                error
            )

            finishAlarm()
        }
    }

    // ==========================================
    // CREATE NOTIFICATION CHANNEL
    // ==========================================

    private fun createNotificationChannel() {

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {

            val channel = NotificationChannel(
                CHANNEL_ID,
                "Prayer Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {

                description =
                    "Kitab-Sunnat prayer alarm controls"

              setSound(null, null)

enableVibration(false)

lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            }

            notificationManager.createNotificationChannel(
                channel
            )
        }
    }

    // ==========================================
    // CREATE DISMISS ACTION
    // ==========================================

    private fun createDismissIntent(
        alarm: NativePrayerAlarm
    ): PendingIntent {

        val intent = Intent(
            this,
            PrayerAlarmService::class.java
        ).apply {

            action = ACTION_DISMISS

            data = Uri.Builder()
                .scheme("kitab-sunnat")
                .authority("prayer-alarm-dismiss")
                .appendPath(alarm.id)
                .appendPath(
                    alarm.triggerTimeMs.toString()
                )
                .build()

            putExtra(
                PrayerAlarmScheduler.EXTRA_ALARM_ID,
                alarm.id
            )

            putExtra(
                PrayerAlarmScheduler.EXTRA_TRIGGER_TIME,
                alarm.triggerTimeMs
            )
        }

        return PendingIntent.getService(
            this,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or
                PendingIntent.FLAG_IMMUTABLE
        )
    }

    // ==========================================
    // CREATE ALARM NOTIFICATION
    // ==========================================

    private fun buildNotification(
        alarm: NativePrayerAlarm?
    ): Notification {

        val builder =
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {

                Notification.Builder(
                    this,
                    CHANNEL_ID
                )

            } else {

                Notification.Builder(this)
                    .setPriority(
                        Notification.PRIORITY_HIGH
                    )
            }

        builder
            .setSmallIcon(
                android.R.drawable.ic_lock_idle_alarm
            )
            .setContentTitle(
                alarm?.let {
                    "${it.prayer} Prayer Alarm"
                } ?: "Prayer Alarm"
            )
            .setContentText(
                if (alarm == null) {
                    "Preparing prayer alarm"
                } else if (alarm.reminderMinutes > 0) {
                    "${alarm.reminderMinutes} minute prayer reminder"
                } else {
                    "It is time for ${alarm.prayer} prayer"
                }
            )
 .setCategory(
    Notification.CATEGORY_ALARM
)
.setVisibility(
    Notification.VISIBILITY_PUBLIC
)
.setOngoing(true)
.setOnlyAlertOnce(true)

        if (alarm != null) {

            builder.addAction(
                Notification.Action.Builder(
                    android.R.drawable.ic_menu_close_clear_cancel,
                    "Dismiss",
                    createDismissIntent(alarm)
                ).build()
            )
        }

        return builder.build()
    }

    // ==========================================
    // START FOREGROUND SERVICE
    // ==========================================

    private fun showForeground(
        notification: Notification
    ) {

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {

            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            )

        } else {

            startForeground(
                NOTIFICATION_ID,
                notification
            )
        }

        foregroundStarted = true
    }

    // ==========================================
    // RELEASE AUDIO AND TIMER
    // ==========================================

    private fun releasePlayback() {

        stopTask?.let {
            handler.removeCallbacks(it)
        }

        stopTask = null

        val currentPlayer = player

        player = null

        currentPlayer?.release()
    }

    // ==========================================
    // FINISH CURRENT ALARM
    // ==========================================

    private fun finishAlarm() {

        releasePlayback()

        activeAlarm = null

        stopIfIdle()
    }

    // ==========================================
    // STOP IDLE SERVICE
    // ==========================================

    private fun stopIfIdle() {

        if (
            activeAlarm != null ||
            pendingLookups > 0
        ) {
            return
        }

        if (foregroundStarted) {

            stopForeground(
                STOP_FOREGROUND_REMOVE
            )

            foregroundStarted = false
        }

        stopSelf()
    }

    // ==========================================
    // SERVICE CLEANUP
    // ==========================================

    override fun onDestroy() {

        destroyed = true

        releasePlayback()

        activeAlarm = null

        handler.removeCallbacksAndMessages(null)

        executor.shutdownNow()

        super.onDestroy()
    }
}