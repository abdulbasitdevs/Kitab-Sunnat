import Ionicons from "@expo/vector-icons/Ionicons";

import { Modal, Pressable, Text, View } from "react-native";

import {
  DEFAULT_READER_APPEARANCE,
  READER_APPEARANCE_OPTIONS,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "../readerAppearance";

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
    handleSelect(DEFAULT_READER_APPEARANCE);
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
              Reading Appearance
            </Text>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close reading appearance"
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

          {/* RESET TO DEFAULT */}

          <Pressable
            onPress={handleReset}
            accessibilityRole="button"
            accessibilityLabel="Restore default reading appearance"
            style={({ pressed }) => [
              styles.resetButton,

              {
                backgroundColor: colors.surface,

                borderColor: colors.border,
              },

              pressed && styles.pressedCard,
            ]}
          >
            <Ionicons name="refresh-outline" size={19} color={colors.primary} />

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
            Appearance applies to the current Surah or Parah only.
          </Text>
        </View>
      </View>
    </Modal>
  );
}
