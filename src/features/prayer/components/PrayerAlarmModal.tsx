import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import {
  canScheduleNativePrayerAlarms,
  canShowNativePrayerAlarmNotifications,
  isNativePrayerAlarmAvailable,
  openNativePrayerAlarmNotificationSettings,
  requestNativePrayerAlarmNotificationPermission,
  requestNativePrayerAlarmPermission,
} from "../prayerAlarmNative";
import type { PrayerAlarmSyncState } from "../useNativePrayerAlarmSync";

import { BrandColors as COLORS } from "../../../constants/theme";

import {
  PRAYER_ALARM_DAYS,
  type AlarmReminderMinutes,
  type AlarmRingDuration,
  type PrayerAlarmDay,
  type PrayerAlarmPreference,
} from "../prayerAlarmTypes";

import type { PrayerName } from "../prayerTypes";

import { styles } from "./PrayerAlarmModal.styles";

// ==========================================
// MODAL PROPS
// ==========================================

type PrayerAlarmModalProps = {
  visible: boolean;
  prayer: PrayerName;
  prayerTime: string;
  preference: PrayerAlarmPreference;
  saving: boolean;
  error: string;
  syncState: PrayerAlarmSyncState;

  onClose: () => void;

  onSave: (preference: PrayerAlarmPreference) => Promise<boolean>;

  onReset: () => Promise<boolean>;
};

// ==========================================
// ALARM OPTIONS
// ==========================================

const REMINDER_OPTIONS: readonly AlarmReminderMinutes[] = [0, 5, 10, 15, 30];

const RING_OPTIONS: readonly AlarmRingDuration[] = [1, 2, 3];

// ==========================================
// PRAYER ICONS
// ==========================================

const PRAYER_ICONS = {
  Fajr: "weather-sunset-up",
  Dhuhr: "weather-sunny",
  Asr: "weather-partly-cloudy",
  Maghrib: "weather-sunset-down",
  Isha: "weather-night",
} as const;

// ==========================================
// GOLDEN TOGGLE SWITCH
// ==========================================

function GoldenSwitch({
  value,
  onChange,
  label,
  disabled,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled: boolean;
}) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      trackColor={{
        false: "#D2D8D1",
        true: COLORS.primary,
      }}
      thumbColor={value ? COLORS.gold : COLORS.white}
      ios_backgroundColor="#D2D8D1"
      accessibilityLabel={label}
    />
  );
}

// ==========================================
// REUSABLE SELECTION OPTION
// ==========================================

function AlarmOption({
  label,
  selected,
  onPress,
  disabled,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{
        checked: selected,
        disabled,
      }}
      style={({ pressed }) => [styles.optionRow, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons
        name={selected ? "radiobox-marked" : "radiobox-blank"}
        size={21}
        color={selected ? COLORS.primary : COLORS.muted}
      />

      <Text style={styles.optionLabel}>{label}</Text>
    </Pressable>
  );
}

// ==========================================
// PRAYER ALARM MODAL
// ==========================================

export default function PrayerAlarmModal({
  visible,
  prayer,
  prayerTime,
  preference,
  saving,
  error,
  syncState,
  onClose,
  onSave,
  onReset,
}: PrayerAlarmModalProps) {
  const [draft, setDraft] = useState<PrayerAlarmPreference>(() => ({
    ...preference,
    days: [...preference.days],
  }));
  const allDaysSelected = draft.days.length === 7;

  const canSave = !saving && (!draft.enabled || draft.days.length > 0);

  // ==========================================
  // NATIVE ALARM PERMISSION STATES
  // ==========================================

  const nativeAvailable = isNativePrayerAlarmAvailable();

  const [permissionState, setPermissionState] = useState<{
    exactAlarm: boolean;
    notifications: boolean;
  } | null>(null);

  const [permissionBusy, setPermissionBusy] = useState(false);

  const [permissionMessage, setPermissionMessage] = useState("");

  const [permissionCheckFailed, setPermissionCheckFailed] = useState(false);

  const [notificationSettingsRequired, setNotificationSettingsRequired] =
    useState(false);

  const [permissionRefresh, setPermissionRefresh] = useState(0);
  // ==========================================
  // CHECK NATIVE ALARM PERMISSIONS
  // ==========================================

  useEffect(() => {
    if (!visible || !nativeAvailable || !draft.enabled) {
      return;
    }

    let active = true;
    let revision = 0;

    async function checkPermissions() {
      const currentRevision = ++revision;

      try {
        const [exactAlarm, notifications] = await Promise.all([
          canScheduleNativePrayerAlarms(),
          canShowNativePrayerAlarmNotifications(),
        ]);

        if (!active || currentRevision !== revision) return;

        setPermissionState({
          exactAlarm,
          notifications,
        });

        setPermissionCheckFailed(false);

        if (notifications) {
          setNotificationSettingsRequired(false);
        }
      } catch {
        if (!active || currentRevision !== revision) return;

        setPermissionState(null);

        setPermissionCheckFailed(true);
      }
    }

    void checkPermissions();

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void checkPermissions();
      }
    });

    return () => {
      active = false;

      subscription.remove();
    };
  }, [visible, nativeAvailable, draft.enabled, permissionRefresh]);

  // ==========================================
  // UPDATE SINGLE SETTING
  // ==========================================

  function update<K extends keyof PrayerAlarmPreference>(
    key: K,
    value: PrayerAlarmPreference[K],
  ) {
    setDraft((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  // ==========================================
  // SELECT ALL DAYS
  // ==========================================

  function toggleEveryDay(enabled: boolean) {
    update("days", enabled ? PRAYER_ALARM_DAYS.map((day) => day.id) : []);
  }

  // ==========================================
  // SELECT INDIVIDUAL DAY
  // ==========================================

  function toggleDay(day: PrayerAlarmDay) {
    setDraft((previous) => ({
      ...previous,

      days: previous.days.includes(day)
        ? previous.days.filter((id) => id !== day)
        : [...previous.days, day].sort((a, b) => a - b),
    }));
  }

  // ==========================================
  // REQUEST EXACT ALARM PERMISSION
  // ==========================================

  async function handleExactAlarmPermission() {
    if (permissionBusy || saving) return;

    setPermissionBusy(true);

    setPermissionMessage("");

    try {
      const granted = await requestNativePrayerAlarmPermission();

      if (!granted) {
        setPermissionMessage(
          "Allow alarms and reminders in Android settings, then return to the app.",
        );
      }
    } catch {
      setPermissionMessage("Could not open alarm permission settings.");
    } finally {
      setPermissionBusy(false);

      setPermissionRefresh((previous) => previous + 1);
    }
  }

  // ==========================================
  // REQUEST NOTIFICATION PERMISSION
  // ==========================================

  async function handleNotificationPermission() {
    if (permissionBusy || saving) return;

    setPermissionBusy(true);

    setPermissionMessage("");

    try {
      if (notificationSettingsRequired) {
        await openNativePrayerAlarmNotificationSettings();
      } else {
        const result = await requestNativePrayerAlarmNotificationPermission();

        if (result === "settings_required") {
          setNotificationSettingsRequired(true);

          setPermissionMessage(
            "Enable prayer alarm notifications in Android settings.",
          );
        } else if (result === "denied") {
          setPermissionMessage(
            "Notification permission is required to display alarm controls.",
          );
        } else if (result === "unavailable") {
          setPermissionMessage(
            "Alarm notifications are unavailable on this platform.",
          );
        }
      }
    } catch {
      setPermissionMessage("Could not update notification permission.");
    } finally {
      setPermissionBusy(false);

      setPermissionRefresh((previous) => previous + 1);
    }
  }

  // ==========================================
  // SAVE AND RESET
  // ==========================================

  async function handleSave() {
    if (!canSave) return;

    const success = await onSave(draft);

    if (success) {
      onClose();
    }
  }

  async function handleReset() {
    if (saving) return;

    const success = await onReset();

    if (success) {
      onClose();
    }
  }

  function handleClose() {
    if (!saving) {
      onClose();
    }
  }

  // ==========================================
  // MODAL UI
  // ==========================================

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard} accessibilityViewIsModal>
          {/* HEADER */}

          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.headerIcon}>
                <MaterialCommunityIcons
                  name="alarm"
                  size={25}
                  color={COLORS.gold}
                />
              </View>

              <View style={styles.headerInfo}>
                <Text style={styles.headerTitle}>{prayer} Alarm</Text>

                <Text style={styles.headerSubtitle}>Prayer alarm settings</Text>
              </View>

              <Pressable
                onPress={handleClose}
                disabled={saving}
                accessibilityRole="button"
                accessibilityLabel="Close alarm settings"
                style={styles.closeButton}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={23}
                  color={COLORS.white}
                />
              </Pressable>
            </View>

            {/* PRAYER TIME */}

            <View style={styles.prayerTimeCard}>
              <MaterialCommunityIcons
                name={PRAYER_ICONS[prayer]}
                size={34}
                color={COLORS.lightGold}
              />

              <View style={styles.prayerTimeInfo}>
                <Text style={styles.prayerTimeLabel}>Prayer Time</Text>

                <Text style={styles.prayerTimeValue}>{prayerTime}</Text>
              </View>

              <Text style={styles.automaticLabel}>Automatic</Text>
            </View>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* ENABLE ALARM */}

            <View style={styles.settingsCard}>
              <View style={styles.settingRow}>
                <MaterialCommunityIcons
                  name={
                    draft.enabled ? "bell-ring-outline" : "bell-off-outline"
                  }
                  size={25}
                  color={draft.enabled ? COLORS.gold : COLORS.muted}
                />

                <View style={styles.settingInfo}>
                  <Text style={styles.sectionTitle}>Enable Alarm</Text>

                  <Text style={styles.settingDescription}>
                    {draft.enabled ? "Alarm enabled" : "Alarm disabled"}
                  </Text>
                </View>

                <GoldenSwitch
                  value={draft.enabled}
                  onChange={(value) => update("enabled", value)}
                  label="Enable Alarm"
                  disabled={saving}
                />
              </View>
            </View>

            {/* NATIVE ALARM PERMISSIONS */}

            {draft.enabled &&
              nativeAvailable &&
              (!permissionState ||
                !permissionState.exactAlarm ||
                !permissionState.notifications) && (
                <View style={styles.settingsCard}>
                  <View style={styles.sectionHeader}>
                    <MaterialCommunityIcons
                      name="shield-check-outline"
                      size={23}
                      color={COLORS.primary}
                    />

                    <Text style={styles.sectionTitle}>Alarm Permissions</Text>
                  </View>

                  {permissionCheckFailed ? (
                    <>
                      <Text style={styles.errorText}>
                        Could not check alarm permissions.
                      </Text>

                      <Pressable
                        onPress={() =>
                          setPermissionRefresh((previous) => previous + 1)
                        }
                        disabled={permissionBusy || saving}
                        accessibilityRole="button"
                        style={styles.resetButton}
                      >
                        <Text style={styles.resetButtonText}>Retry</Text>
                      </Pressable>
                    </>
                  ) : !permissionState ? (
                    <ActivityIndicator color={COLORS.primary} />
                  ) : (
                    <>
                      {!permissionState.exactAlarm && (
                        <>
                          <Text style={styles.settingDescription}>
                            Allow exact alarms to receive reminders at the
                            correct prayer time.
                          </Text>

                          <Pressable
                            onPress={handleExactAlarmPermission}
                            disabled={permissionBusy || saving}
                            accessibilityRole="button"
                            style={({ pressed }) => [
                              styles.resetButton,
                              pressed && styles.pressed,
                            ]}
                          >
                            <MaterialCommunityIcons
                              name="alarm"
                              size={20}
                              color={COLORS.primary}
                            />

                            <Text style={styles.resetButtonText}>
                              Allow Exact Alarms
                            </Text>
                          </Pressable>
                        </>
                      )}

                      {!permissionState.notifications && (
                        <>
                          <Text style={styles.settingDescription}>
                            Enable notifications to display prayer alarm
                            controls and the Dismiss button.
                          </Text>

                          <Pressable
                            onPress={handleNotificationPermission}
                            disabled={permissionBusy || saving}
                            accessibilityRole="button"
                            style={({ pressed }) => [
                              styles.resetButton,
                              pressed && styles.pressed,
                            ]}
                          >
                            <MaterialCommunityIcons
                              name="bell-outline"
                              size={20}
                              color={COLORS.primary}
                            />

                            <Text style={styles.resetButtonText}>
                              {notificationSettingsRequired
                                ? "Open Notification Settings"
                                : "Allow Notifications"}
                            </Text>
                          </Pressable>
                        </>
                      )}
                    </>
                  )}

                  {permissionBusy && (
                    <ActivityIndicator color={COLORS.primary} />
                  )}

                  {permissionMessage !== "" && (
                    <Text style={styles.settingDescription}>
                      {permissionMessage}
                    </Text>
                  )}
                </View>
              )}

            {/* ENABLED ALARM SETTINGS */}

            {draft.enabled ? (
              <>
                {/* REPEAT DAYS */}

                <View style={styles.settingsCard}>
                  <View style={styles.sectionHeader}>
                    <MaterialCommunityIcons
                      name="calendar-month-outline"
                      size={22}
                      color={COLORS.primary}
                    />

                    <Text style={styles.sectionTitle}>Repeat Days</Text>
                  </View>

                  <View style={styles.settingRow}>
                    <View style={styles.settingInfo}>
                      <Text style={styles.settingLabel}>Every Day</Text>

                      <Text style={styles.settingDescription}>
                        Select all seven days
                      </Text>
                    </View>

                    <GoldenSwitch
                      value={allDaysSelected}
                      onChange={toggleEveryDay}
                      label="Every Day"
                      disabled={saving}
                    />
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.daysRow}>
                    {PRAYER_ALARM_DAYS.map((day) => {
                      const checked = draft.days.includes(day.id);

                      return (
                        <Pressable
                          key={day.id}
                          disabled={saving}
                          onPress={() => toggleDay(day.id)}
                          accessibilityRole="checkbox"
                          accessibilityLabel={day.name}
                          accessibilityState={{
                            checked,
                            disabled: saving,
                          }}
                          style={[
                            styles.dayButton,
                            checked && styles.selectedDayButton,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayLabel,
                              checked && styles.selectedDayLabel,
                            ]}
                          >
                            {day.label}
                          </Text>

                          <MaterialCommunityIcons
                            name={
                              checked
                                ? "checkbox-marked"
                                : "checkbox-blank-outline"
                            }
                            size={21}
                            color={checked ? COLORS.primary : COLORS.muted}
                          />
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text style={styles.settingDescription}>
                    {allDaysSelected
                      ? "Every day — All 7 days selected"
                      : `${draft.days.length} days selected`}
                  </Text>
                </View>

                {/* REMINDER TIME */}

                <View style={styles.settingsCard}>
                  <View style={styles.sectionHeader}>
                    <MaterialCommunityIcons
                      name="clock-outline"
                      size={22}
                      color={COLORS.primary}
                    />

                    <Text style={styles.sectionTitle}>Reminder Time</Text>
                  </View>

                  {REMINDER_OPTIONS.map((minutes) => (
                    <AlarmOption
                      key={minutes}
                      label={
                        minutes === 0
                          ? "At prayer time"
                          : `${minutes} minutes before`
                      }
                      selected={draft.reminderMinutes === minutes}
                      disabled={saving}
                      onPress={() => update("reminderMinutes", minutes)}
                    />
                  ))}
                </View>

                {/* RING DURATION */}

                <View style={styles.settingsCard}>
                  <View style={styles.sectionHeader}>
                    <MaterialCommunityIcons
                      name="timer-outline"
                      size={22}
                      color={COLORS.primary}
                    />

                    <Text style={styles.sectionTitle}>Ring Duration</Text>
                  </View>

                  {RING_OPTIONS.map((minutes) => (
                    <AlarmOption
                      key={minutes}
                      label={
                        minutes === 1
                          ? "1 Minute (Default)"
                          : `${minutes} Minutes`
                      }
                      selected={draft.ringDuration === minutes}
                      disabled={saving}
                      onPress={() => update("ringDuration", minutes)}
                    />
                  ))}

                  <Text style={styles.settingDescription}>
                    Requested ringing duration: {draft.ringDuration}{" "}
                    {draft.ringDuration === 1 ? "minute" : "minutes"}.
                  </Text>
                </View>

                {/* ALARM SOUND */}

                <View style={styles.settingsCard}>
                  <View style={styles.settingRow}>
                    <MaterialCommunityIcons
                      name="volume-high"
                      size={24}
                      color={COLORS.primary}
                    />

                    <View style={styles.settingInfo}>
                      <Text style={styles.sectionTitle}>Alarm Sound</Text>

                      <Text style={styles.settingDescription}>
                        Device alarm tone where supported
                      </Text>
                    </View>

                    <Text style={styles.soundValue}>Default</Text>
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.disabledState}>
                <MaterialCommunityIcons
                  name="bell-off-outline"
                  size={38}
                  color={COLORS.muted}
                />

                <Text style={styles.disabledTitle}>Alarm is turned off</Text>

                <Text style={styles.disabledDescription}>
                  Enable the alarm to configure its settings.
                </Text>
              </View>
            )}

            {/* VALIDATION */}

            {draft.enabled && draft.days.length === 0 && (
              <Text style={styles.errorText}>
                Please select at least one day.
              </Text>
            )}

            {error !== "" && <Text style={styles.errorText}>{error}</Text>}

            {/* SAVE ALARM */}

            <Pressable
              onPress={handleSave}
              disabled={!canSave}
              accessibilityRole="button"
              accessibilityLabel="Save Alarm"
              style={({ pressed }) => [
                styles.saveButton,
                !canSave && styles.disabledButton,
                pressed && styles.pressed,
              ]}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.lightGold} />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="check-circle-outline"
                    size={21}
                    color={COLORS.lightGold}
                  />

                  <Text style={styles.saveButtonText}>Save Alarm</Text>
                </>
              )}
            </Pressable>

            {/* SET TO DEFAULT */}

            <Pressable
              onPress={handleReset}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Set to Default"
              style={({ pressed }) => [
                styles.resetButton,
                saving && styles.disabledButton,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name="refresh"
                size={20}
                color={COLORS.primary}
              />

              <Text style={styles.resetButtonText}>Set to Default</Text>
            </Pressable>

            {/* FOOTER */}

            <Text style={styles.footerText}>
              Settings apply to {prayer} only.
            </Text>

            <Text style={styles.footerText}>
              {syncState.status === "idle" &&
                "Preparing prayer alarm settings..."}

              {syncState.status === "unavailable" &&
                "Native prayer alarms are unavailable on this platform or app build."}

              {syncState.status === "syncing" &&
                "Synchronizing prayer alarms..."}

              {syncState.status === "disabled" &&
                "No prayer alarms are currently enabled for scheduling."}

              {syncState.status === "permission_required" &&
                "Exact alarm permission is required to schedule prayer alarms."}

              {syncState.status === "synced" &&
                `Prayer alarms synchronized. Upcoming alarms: ${syncState.scheduledCount}.`}

              {syncState.status === "error" &&
                "Could not synchronize prayer alarms. Please reopen the app to retry."}
            </Text>

            {syncState.status === "synced" &&
              syncState.notificationsEnabled === false && (
                <Text style={styles.footerText}>
                  Notifications are disabled. Enable notifications in your
                  device settings to view alarm notifications.
                </Text>
              )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
