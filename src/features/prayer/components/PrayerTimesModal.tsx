import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

import type React from "react";

import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { BrandColors as COLORS } from "../../../constants/theme";

import { formatPrayerTime, getPrayerDateKey } from "../prayerCalculator";

import type {
  DailyPrayerTimes,
  PrayerCalculationMethod,
  PrayerEntry,
  PrayerLocation,
  PrayerName,
  PrayerPreferences,
} from "../prayerTypes";

import { styles } from "./PrayerTimesModal.styles";
// ==========================================
// PRAYER MODAL TYPES
// ==========================================

type PrayerTimesModalProps = {
  visible: boolean;
  onClose: () => void;
  location: PrayerLocation;
  schedule: DailyPrayerTimes | null;
  upcomingPrayer: PrayerEntry | null;
  preferences: PrayerPreferences;
  selectedPrayer: PrayerName | null;
  onSelectPrayer: (prayer: PrayerName) => void;
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

// ==========================================
// PRAYER INFORMATION
// ==========================================

const PRAYER_NAMES: readonly PrayerName[] = [
  "Fajr",
  "Dhuhr",
  "Asr",
  "Maghrib",
  "Isha",
];

const PRAYER_ICONS: Record<PrayerName, IconName> = {
  Fajr: "weather-sunset-up",
  Dhuhr: "weather-sunny",
  Asr: "weather-partly-cloudy",
  Maghrib: "weather-sunset-down",
  Isha: "weather-night",
};

const PRAYER_DESCRIPTIONS: Record<PrayerName, string> = {
  Fajr: "The dawn prayer.",
  Dhuhr: "The midday prayer.",
  Asr: "The afternoon prayer.",
  Maghrib: "The sunset prayer.",
  Isha: "The night prayer.",
};

const METHOD_LABELS: Record<PrayerCalculationMethod, string> = {
  Karachi: "University of Islamic Sciences, Karachi",
  MuslimWorldLeague: "Muslim World League",
  Egyptian: "Egyptian General Authority",
  UmmAlQura: "Umm al-Qura University",
  NorthAmerica: "North America (ISNA)",
};

// ==========================================
// PRAYER TIMES MODAL
// ==========================================

export default function PrayerTimesModal({
  visible,
  onClose,
  location,
  schedule,
  upcomingPrayer,
  preferences,
  selectedPrayer,
  onSelectPrayer,
}: PrayerTimesModalProps) {
  const selectedEntry = schedule?.prayers.find(
    (prayer) => prayer.name === selectedPrayer,
  );

  const isUpcomingToday =
    upcomingPrayer !== null &&
    schedule !== null &&
    getPrayerDateKey(upcomingPrayer.time, location.timeZone) ===
      schedule.dateKey;

  const displayDate = schedule
    ? new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${schedule.dateKey}T12:00:00Z`))
    : "Date unavailable";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close prayer times"
          accessibilityRole="button"
        />

        <View style={styles.modalCard} accessibilityViewIsModal>
          {/* MODAL HEADER */}

          <View style={styles.header}>
            <View style={styles.handle} />

            <View style={styles.headerTop}>
              <View style={styles.headerTitleSection}>
                <Text style={styles.headerTitle}>Prayer Times</Text>

                <Text style={styles.headerSubtitle}>
                  Your daily prayer schedule
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
                activeOpacity={0.75}
                accessibilityLabel="Close"
                accessibilityRole="button"
              >
                <MaterialCommunityIcons
                  name="close"
                  size={25}
                  color={COLORS.white}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.locationRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={20}
                color={COLORS.lightGold}
              />

              <Text style={styles.locationText}>
                {location.city}, {location.country}
              </Text>
            </View>

            <Text style={styles.dateText}>{displayDate}</Text>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* PRAYER LIST */}

            {PRAYER_NAMES.map((name) => {
              const prayer = schedule?.prayers.find(
                (item) => item.name === name,
              );

              const isSelected = selectedPrayer === name;

              const isUpcoming =
                isUpcomingToday && upcomingPrayer?.name === name;

              const time = prayer
                ? formatPrayerTime(prayer.time, location.timeZone)
                : "--:--";

              return (
                <TouchableOpacity
                  key={name}
                  style={[styles.prayerRow, isSelected && styles.selectedRow]}
                  onPress={() => onSelectPrayer(name)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`${name}, ${time}`}
                  accessibilityState={{
                    selected: isSelected,
                  }}
                >
                  <View
                    style={[
                      styles.prayerIcon,
                      isSelected && styles.selectedPrayerIcon,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={PRAYER_ICONS[name]}
                      size={25}
                      color={isSelected ? COLORS.lightGold : COLORS.primary}
                    />
                  </View>

                  <View style={styles.prayerNameSection}>
                    <Text style={styles.prayerName}>{name}</Text>

                    {isUpcoming && (
                      <Text style={styles.upcomingLabel}>Upcoming Prayer</Text>
                    )}
                  </View>

                  <Text style={styles.prayerTime}>{time}</Text>

                  <MaterialCommunityIcons
                    name={isSelected ? "chevron-down" : "chevron-right"}
                    size={21}
                    color={COLORS.primary}
                  />
                </TouchableOpacity>
              );
            })}

            {/* SELECTED PRAYER DETAILS */}

            {selectedPrayer && (
              <View style={styles.detailsCard}>
                <View style={styles.detailsHeader}>
                  <MaterialCommunityIcons
                    name={PRAYER_ICONS[selectedPrayer]}
                    size={25}
                    color={COLORS.primary}
                  />

                  <Text style={styles.detailsTitle}>
                    {selectedPrayer} Prayer
                  </Text>
                </View>

                <Text style={styles.detailsDescription}>
                  {PRAYER_DESCRIPTIONS[selectedPrayer]}
                </Text>

                <View style={styles.detailsDivider} />

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Start time</Text>

                  <Text style={styles.detailValue}>
                    {selectedEntry
                      ? formatPrayerTime(selectedEntry.time, location.timeZone)
                      : "Unavailable"}
                  </Text>
                </View>

                {selectedPrayer === "Fajr" && schedule && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Sunrise</Text>

                    <Text style={styles.detailValue}>
                      {formatPrayerTime(schedule.sunrise, location.timeZone)}
                    </Text>
                  </View>
                )}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Calculation method</Text>

                  <Text style={styles.detailValue}>
                    {METHOD_LABELS[preferences.calculationMethod]}
                  </Text>
                </View>

                {selectedPrayer === "Asr" && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Asr calculation</Text>

                    <Text style={styles.detailValue}>
                      {preferences.asrCalculation === "hanafi"
                        ? "Hanafi"
                        : "Standard"}
                    </Text>
                  </View>
                )}

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Timezone</Text>

                  <Text style={styles.detailValue}>{location.timeZone}</Text>
                </View>
              </View>
            )}

            {/* CALCULATION STATUS */}

            <View style={styles.footer}>
              <MaterialCommunityIcons
                name="information-outline"
                size={17}
                color={COLORS.muted}
              />

              <Text style={styles.footerText}>
                Calculated offline. Local mosque timings may vary.
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
