import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import { BrandColors as COLORS } from "../../../constants/theme";

import {
  OFFLINE_PRAYER_CITY_COUNT,
  searchPrayerCities,
} from "../prayerLocationRepository";

import type { OfflinePrayerCity } from "../prayerTypes";

import { styles } from "./PrayerLocationModal.styles";

// ==========================================
// MODAL PROPS
// ==========================================

type PrayerLocationModalProps = {
  visible: boolean;
  location: OfflinePrayerCity | null;
  loading: boolean;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSave: (cityId: string) => Promise<boolean>;
};

// ==========================================
// CITY SELECTION MODAL
// ==========================================

export default function PrayerLocationModal({
  visible,
  location,
  loading,
  saving,
  error,
  onClose,
  onSave,
}: PrayerLocationModalProps) {
  // ==========================================
  // LOCAL DRAFT STATE
  // ==========================================

  const [query, setQuery] = useState("");

  const [selectedCityId, setSelectedCityId] = useState<string | null>(
    location?.id ?? null,
  );

  // ==========================================
  // OFFLINE CITY SEARCH
  // ==========================================

  const filteredCities = useMemo(() => searchPrayerCities(query), [query]);

  const selectedCityIsVisible = filteredCities.some(
    (city) => city.id === selectedCityId,
  );

  const canSave =
    !loading &&
    !saving &&
    selectedCityId !== null &&
    selectedCityId !== location?.id &&
    selectedCityIsVisible;

  // ==========================================
  // SAVE AND CLOSE HANDLERS
  // ==========================================

  async function handleSave() {
    if (!canSave || selectedCityId === null) {
      return;
    }

    const success = await onSave(selectedCityId);

    if (success) {
      onClose();
    }
  }

  function handleClose() {
    if (!saving) {
      onClose();
    }
  }

  function clearSearch() {
    setQuery("");
  }

  // ==========================================
  // RENDER INDIVIDUAL CITY
  // ==========================================

  function renderCity({ item }: { item: OfflinePrayerCity }) {
    const isSelected = selectedCityId === item.id;

    return (
      <Pressable
        onPress={() => setSelectedCityId(item.id)}
        disabled={saving}
        accessibilityRole="radio"
        accessibilityLabel={`${item.city}, ${item.region}`}
        accessibilityState={{
          checked: isSelected,
          disabled: saving,
        }}
        style={({ pressed }) => [
          styles.cityRow,
          isSelected && styles.selectedCityRow,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.cityIcon}>
          <MaterialCommunityIcons
            name="map-marker-outline"
            size={22}
            color={COLORS.primary}
          />
        </View>

        <View style={styles.cityInfo}>
          <Text
            style={[styles.cityName, isSelected && styles.selectedCityName]}
          >
            {item.city}
          </Text>

          <Text style={styles.cityRegion}>{item.region}</Text>
        </View>

        <MaterialCommunityIcons
          name={isSelected ? "radiobox-marked" : "radiobox-blank"}
          size={23}
          color={isSelected ? COLORS.primary : COLORS.muted}
        />
      </Pressable>
    );
  }

  // ==========================================
  // CITY NOT FOUND
  // ==========================================

  function renderEmptyState() {
    return (
      <View style={styles.emptyState}>
        <View style={styles.emptyIcon}>
          <MaterialCommunityIcons
            name="map-marker-off-outline"
            size={34}
            color={COLORS.muted}
          />
        </View>

        <Text style={styles.emptyTitle}>City Not Found</Text>

        <Text style={styles.emptyDescription}>
          Your city is not available in our offline city list.
        </Text>

        <Text style={styles.emptyDescription}>
          Please check the spelling or choose a nearby available city. Prayer
          times may differ from your actual location.
        </Text>

        <Pressable
          onPress={clearSearch}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="View all cities"
          style={({ pressed }) => [
            styles.viewAllButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.viewAllButtonText}>View All Cities</Text>
        </Pressable>
      </View>
    );
  }

  // ==========================================
  // MODAL UI
  // ==========================================

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={handleClose}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="Close location selection"
        />

        <View style={styles.modalCard} accessibilityViewIsModal>
          {/* HEADER */}

          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.headerIcon}>
                <MaterialCommunityIcons
                  name="map-marker-radius-outline"
                  size={28}
                  color={COLORS.gold}
                />
              </View>

              <View style={styles.headerInfo}>
                <Text style={styles.headerTitle}>Select Location</Text>

                <Text style={styles.headerSubtitle}>
                  Choose your city for local prayer times
                </Text>
              </View>

              <Pressable
                onPress={handleClose}
                disabled={saving}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={styles.closeButton}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={23}
                  color={COLORS.white}
                />
              </Pressable>
            </View>
          </View>

          {/* LOADING STATE */}

          {loading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="small" color={COLORS.primary} />

              <Text style={styles.loadingText}>Loading saved location...</Text>
            </View>
          ) : (
            <>
              <View style={styles.content}>
                {/* CURRENT SAVED LOCATION */}

                <View style={styles.currentLocationCard}>
                  <MaterialCommunityIcons
                    name="map-marker"
                    size={28}
                    color={COLORS.primary}
                  />

                  <View style={styles.currentLocationInfo}>
                    <Text style={styles.currentLocationLabel}>
                      Current Saved Location
                    </Text>

                    <Text style={styles.currentLocationName}>
                      {location
                        ? `${location.city}, ${location.country}`
                        : "Location unavailable"}
                    </Text>

                    {location && (
                      <Text style={styles.currentLocationRegion}>
                        {location.region}
                      </Text>
                    )}
                  </View>

                  <MaterialCommunityIcons
                    name={location ? "check-circle" : "alert-circle-outline"}
                    size={23}
                    color={location ? COLORS.success : COLORS.warning}
                  />
                </View>

                {/* CITY SELECTION HEADING */}

                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Select City</Text>

                  <Text style={styles.countryLabel}>Pakistan</Text>
                </View>

                {/* SEARCH INPUT */}

                <View style={styles.searchContainer}>
                  <MaterialCommunityIcons
                    name="magnify"
                    size={23}
                    color={COLORS.muted}
                  />

                  <TextInput
                    style={styles.searchInput}
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search your city..."
                    placeholderTextColor={COLORS.muted}
                    editable={!saving}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                    accessibilityLabel="Search cities"
                  />

                  {query.length > 0 && (
                    <Pressable
                      onPress={clearSearch}
                      disabled={saving}
                      style={styles.clearSearchButton}
                      accessibilityRole="button"
                      accessibilityLabel="Clear search"
                    >
                      <MaterialCommunityIcons
                        name="close-circle-outline"
                        size={21}
                        color={COLORS.muted}
                      />
                    </Pressable>
                  )}
                </View>

                {/* SEARCH RESULT COUNT */}

                <Text
                  style={styles.resultCount}
                  accessibilityLiveRegion="polite"
                >
                  {query.trim()
                    ? `${filteredCities.length} of ${OFFLINE_PRAYER_CITY_COUNT} cities found`
                    : `${OFFLINE_PRAYER_CITY_COUNT} offline cities available`}
                </Text>

                {/* STORAGE ERROR */}

                {error !== "" && (
                  <View style={styles.errorCard}>
                    <MaterialCommunityIcons
                      name="alert-circle-outline"
                      size={22}
                      color={COLORS.error}
                    />

                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                {/* OFFLINE CITY LIST */}

                <FlatList
                  style={styles.cityList}
                  data={filteredCities}
                  keyExtractor={(item) => item.id}
                  renderItem={renderCity}
                  extraData={selectedCityId}
                  contentContainerStyle={[
                    styles.cityListContent,
                    filteredCities.length === 0 && styles.emptyListContent,
                  ]}
                  ListEmptyComponent={renderEmptyState}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  initialNumToRender={12}
                />
              </View>

              {/* FIXED FOOTER */}

              <View style={styles.footer}>
                <Pressable
                  onPress={handleSave}
                  disabled={!canSave}
                  accessibilityRole="button"
                  accessibilityLabel="Save Location"
                  accessibilityState={{
                    disabled: !canSave,
                    busy: saving,
                  }}
                  style={({ pressed }) => [
                    styles.saveButton,
                    !canSave && styles.disabledButton,
                    pressed && styles.pressed,
                  ]}
                >
                  {saving ? (
                    <>
                      <ActivityIndicator
                        size="small"
                        color={COLORS.lightGold}
                      />

                      <Text style={styles.saveButtonText}>
                        Saving Location...
                      </Text>
                    </>
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="check-circle-outline"
                        size={22}
                        color={COLORS.lightGold}
                      />

                      <Text style={styles.saveButtonText}>Save Location</Text>
                    </>
                  )}
                </Pressable>

                <View style={styles.offlineInfo}>
                  <MaterialCommunityIcons
                    name="wifi-off"
                    size={17}
                    color={COLORS.muted}
                  />

                  <Text style={styles.offlineText}>
                    100% Offline · No GPS required
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
