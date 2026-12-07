import Ionicons from "@expo/vector-icons/Ionicons";

import Slider from "@react-native-community/slider";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { useQuranSession } from "../QuranSessionContext";

import {
  DEFAULT_READER_APPEARANCE,
  READER_APPEARANCE_OPTIONS,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "../readerAppearance";
import {
  READER_FONT_SIZE_LIMITS,
  type ReaderFontSizeKey,
} from "../readerDisplayPreferences";

import { styles } from "./ReaderAppearanceModal.styles";

// ============================================
// MODAL PROPS
// ============================================

type ReaderAppearanceModalProps = {
  visible: boolean;

  appearance: ReaderAppearance;

  onSelect: (appearance: ReaderAppearance) => void;

  onClose: () => void;
};

// ============================================
// READING APPEARANCE MODAL
// ============================================

export default function ReaderAppearanceModal({
  visible,
  appearance,
  onSelect,
  onClose,
}: ReaderAppearanceModalProps) {
  const colors = getReaderAppearanceColors(appearance);

  // ==========================================
  // SHARED READER DISPLAY SETTINGS
  // ==========================================

  const {
    displayPreferences,
    setShowArabic,
    setShowTranslation,
    setReaderFontSize,
    resetDisplayPreferences,
  } = useQuranSession();

  const fontSizeOptions: {
    key: ReaderFontSizeKey;
    label: string;
  }[] = [
    {
      key: "arabicFontSize",
      label: "Arabic Font Size",
    },
    {
      key: "translationFontSize",
      label: "Translation Font Size",
    },
    {
      key: "tafseerFontSize",
      label: "Tafseer Font Size",
    },
  ];

  const sliderTrackColor = appearance === "light" ? "#C9DFD0" : colors.border;

  const sliderThumbColor = appearance === "dark" ? "#E3CC97" : "#D4AF37";

  // ==========================================
  // SELECT APPEARANCE
  // ==========================================

  const handleSelect = (selectedAppearance: ReaderAppearance) => {
    onSelect(selectedAppearance);

    onClose();
  };

  // ==========================================
  // RESET DEFAULT APPEARANCE
  // ==========================================

  const handleReset = () => {
    resetDisplayPreferences();

    onSelect(DEFAULT_READER_APPEARANCE);
  };

  // ==========================================
  // MODAL UI
  // ==========================================

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,

          {
            backgroundColor: colors.overlay,
          },
        ]}
      >
        {/* BACKDROP */}

        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessible={false}
        />

        {/* BOTTOM SHEET */}

        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,

            {
              backgroundColor: colors.card,
            },
          ]}
        >
          {/* HANDLE */}

          <View
            style={[
              styles.handle,

              {
                backgroundColor: colors.border,
              },
            ]}
          />

          {/* HEADER */}

          <View
            style={[
              styles.header,

              {
                borderBottomColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.headerIcon,

                {
                  backgroundColor: colors.buttonBackground,
                },
              ]}
            >
              <Ionicons
                name="settings-outline"
                size={22}
                color={colors.primary}
              />
            </View>

            <Text
              style={[
                styles.title,

                {
                  color: colors.primary,
                },
              ]}
            >
              Reader Settings
            </Text>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close reader settings"
              hitSlop={8}
              style={[
                styles.closeButton,

                {
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Ionicons name="close-outline" size={23} color={colors.primary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* APPEARANCE OPTIONS */}

            <View style={styles.optionsRow}>
              {READER_APPEARANCE_OPTIONS.map((option) => {
                const optionColors = getReaderAppearanceColors(option.id);

                const isSelected = appearance === option.id;

                return (
                  <Pressable
                    key={option.id}
                    onPress={() => handleSelect(option.id)}
                    accessibilityRole="radio"
                    accessibilityLabel={`${option.name} reading appearance`}
                    accessibilityState={{
                      checked: isSelected,
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,

                      {
                        backgroundColor: optionColors.card,

                        borderColor: isSelected
                          ? optionColors.selectedBorder
                          : optionColors.border,
                      },

                      pressed && styles.pressedCard,
                    ]}
                  >
                    {/* APPEARANCE ICON */}

                    <View
                      style={[
                        styles.optionIcon,

                        {
                          backgroundColor: optionColors.buttonBackground,
                        },
                      ]}
                    >
                      <Ionicons
                        name={option.icon}
                        size={25}
                        color={optionColors.primary}
                      />
                    </View>

                    {/* APPEARANCE NAME */}

                    <Text
                      style={[
                        styles.optionName,

                        {
                          color: optionColors.text,
                        },
                      ]}
                    >
                      {option.name}
                    </Text>

                    <Text
                      style={[
                        styles.optionUrdu,

                        {
                          color: optionColors.secondary,
                        },
                      ]}
                    >
                      {option.nameUrdu}
                    </Text>

                    {/* SELECTION INDICATOR */}

                    <Ionicons
                      name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                      size={20}
                      color={
                        isSelected ? optionColors.primary : optionColors.muted
                      }
                    />
                  </Pressable>
                );
              })}
            </View>
            {/* ====================================== */}
            {/* VIEW SETTINGS */}
            {/* ====================================== */}

            <View
              style={[
                styles.settingsSection,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                View Settings
              </Text>

              {/* SHOW ARABIC */}

              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Show Arabic"
                accessibilityState={{
                  checked: displayPreferences.showArabic,
                }}
                onPress={() => setShowArabic(!displayPreferences.showArabic)}
                style={({ pressed }) => [
                  styles.checkboxRow,
                  pressed && styles.pressedCard,
                ]}
              >
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  Show Arabic
                </Text>

                <Ionicons
                  name={
                    displayPreferences.showArabic
                      ? "checkbox"
                      : "square-outline"
                  }
                  size={25}
                  color={
                    displayPreferences.showArabic
                      ? colors.primary
                      : colors.muted
                  }
                />
              </Pressable>

              <View
                style={[
                  styles.settingDivider,
                  { backgroundColor: colors.border },
                ]}
              />

              {/* SHOW TRANSLATION */}

              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Show Translation"
                accessibilityState={{
                  checked: displayPreferences.showTranslation,
                }}
                onPress={() =>
                  setShowTranslation(!displayPreferences.showTranslation)
                }
                style={({ pressed }) => [
                  styles.checkboxRow,
                  pressed && styles.pressedCard,
                ]}
              >
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  Show Translation
                </Text>

                <Ionicons
                  name={
                    displayPreferences.showTranslation
                      ? "checkbox"
                      : "square-outline"
                  }
                  size={25}
                  color={
                    displayPreferences.showTranslation
                      ? colors.primary
                      : colors.muted
                  }
                />
              </Pressable>
            </View>

            {/* ====================================== */}
            {/* FONT SIZE SETTINGS */}
            {/* ====================================== */}

            <View
              style={[
                styles.settingsSection,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                Font Size Settings
              </Text>

              {fontSizeOptions.map((option, index) => {
                const limits = READER_FONT_SIZE_LIMITS[option.key];

                const currentValue = displayPreferences[option.key];

                return (
                  <View key={option.key} style={styles.fontSizeGroup}>
                    {/* FONT SIZE LABEL AND VALUE */}

                    <View style={styles.fontSizeHeader}>
                      <Text
                        style={[styles.settingLabel, { color: colors.text }]}
                      >
                        {option.label}
                      </Text>

                      <View
                        style={[
                          styles.fontValueBadge,
                          {
                            backgroundColor: colors.buttonBackground,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.fontValueText,
                            { color: colors.primary },
                          ]}
                        >
                          {currentValue}
                        </Text>
                      </View>
                    </View>

                    {/* DRAGGABLE FONT SIZE SLIDER */}

                    <View style={styles.sliderRow}>
                      <Text
                        style={[styles.smallFontIcon, { color: colors.muted }]}
                      >
                        A
                      </Text>

                      <Slider
                        style={styles.slider}
                        minimumValue={limits.min}
                        maximumValue={limits.max}
                        step={limits.step}
                        value={currentValue}
                        minimumTrackTintColor={colors.primary}
                        maximumTrackTintColor={sliderTrackColor}
                        thumbTintColor={sliderThumbColor}
                        accessibilityLabel={option.label}
                        onValueChange={(value) =>
                          setReaderFontSize(option.key, value)
                        }
                      />

                      <Text
                        style={[
                          styles.largeFontIcon,
                          { color: colors.primary },
                        ]}
                      >
                        A
                      </Text>
                    </View>

                    {index < fontSizeOptions.length - 1 && (
                      <View
                        style={[
                          styles.settingDivider,
                          { backgroundColor: colors.border },
                        ]}
                      />
                    )}
                  </View>
                );
              })}
            </View>

            {/* RESET TO DEFAULT */}

            <Pressable
              onPress={handleReset}
              accessibilityRole="button"
              accessibilityLabel="Restore default reader settings"
              style={({ pressed }) => [
                styles.resetButton,

                {
                  backgroundColor: colors.surface,

                  borderColor: colors.border,
                },

                pressed && styles.pressedCard,
              ]}
            >
              <Ionicons
                name="refresh-outline"
                size={19}
                color={colors.primary}
              />

              <Text
                style={[
                  styles.resetText,

                  {
                    color: colors.primary,
                  },
                ]}
              >
                Set to Default
              </Text>
            </Pressable>

            {/* TEMPORARY APPEARANCE INFORMATION */}

            <Text
              style={[
                styles.footerNote,

                {
                  color: colors.muted,
                },
              ]}
            >
              View and font size settings apply throughout the current app
              session. Appearance applies to the current Surah or Parah only.
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
