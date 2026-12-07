import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";

import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { useQuranSession } from "../QuranSessionContext";

import {
  DEFAULT_ENGLISH_TRANSLATION_ID,
  DEFAULT_TAFSEER_ID,
  DEFAULT_TRANSLATION_ID,
} from "../readerSources";

import {
  DEFAULT_READER_APPEARANCE,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "../readerAppearance";

import type { AyahOptionsMode } from "./AyahCard";

import { getAyahOptionsModalStyles } from "./AyahOptionsModal.styles";

// ==========================================
// TYPES
// ==========================================

export type ReaderSourceOption = {
  id: string;
  name: string;
  author?: string;
  available: boolean;
};

export type AyahShareAction = "copy" | "whatsapp" | "facebook" | "share";

type ModalPage = "options" | AyahOptionsMode;

type IconName = React.ComponentProps<typeof Ionicons>["name"];

type AyahOptionsModalProps = {
  visible: boolean;
  appearance?: ReaderAppearance;
  scope?: "ayah" | "global";
  mode?: AyahOptionsMode;
  ayahReference?: string;

  translations: ReaderSourceOption[];

  selectedTranslationId: string;
  selectedTafseerId: string;

  onClose: () => void;
  onSelectTranslation: (id: string) => void;
  onSelectTafseer: (id: string) => void;

  onResetTranslation?: () => void;
  onResetTafseer?: () => void;
  onSelectEnglish?: () => void;

  onAction?: (action: AyahShareAction) => void | Promise<void>;
};

// ==========================================
// SOURCE ORDERING
// ==========================================

function sortSources(
  sources: readonly ReaderSourceOption[],
  defaultId: string,
): ReaderSourceOption[] {
  return [...sources].sort((a, b) => {
    if (a.id === b.id) return 0;
    if (a.id === defaultId) return -1;
    if (b.id === defaultId) return 1;

    return 0;
  });
}

// ==========================================
// MODAL COMPONENT
// ==========================================

export default function AyahOptionsModal({
  visible,
  appearance = DEFAULT_READER_APPEARANCE,
  scope = "ayah",
  mode,
  ayahReference,
  translations,
  selectedTranslationId,
  selectedTafseerId,
  onClose,
  onSelectTranslation,
  onSelectTafseer,
  onResetTranslation,
  onResetTafseer,
  onSelectEnglish,
  onAction,
}: AyahOptionsModalProps) {
  const colors = getReaderAppearanceColors(appearance);

  const styles = getAyahOptionsModalStyles(appearance);

  const selectedCheckColor =
    appearance === "dark" ? colors.background : "#FFFFFF";

  // ========================================
  // QURAN SESSION
  // ========================================

  const {
    translationLanguage,
    translationLanguages,
    englishTranslationSources,
    setTranslation,
    tafseerSources,
  } = useQuranSession();

  const [page, setPage] = useState<ModalPage>(mode ?? "options");

  const isGlobal = scope === "global";

  // ========================================
  // POPUP PAGE CONTROL
  // ========================================

  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPage(mode ?? "options");
    }
  }, [visible, mode]);

  const handleClose = () => {
    onClose();
  };

  const handleBack = () => {
    if (!mode && page !== "options") {
      setPage("options");
      return;
    }

    handleClose();
  };

  // ========================================
  // ENGLISH SOURCE AVAILABILITY
  // ========================================

  const englishSource = englishTranslationSources.find(
    (source) => source.id === DEFAULT_ENGLISH_TRANSLATION_ID,
  );

  const englishAvailable = englishSource?.available === true;

  const englishSelected =
    englishAvailable &&
    translationLanguage === "en" &&
    selectedTranslationId === DEFAULT_ENGLISH_TRANSLATION_ID;

  // ========================================
  // URDU SOURCE AVAILABILITY
  // ========================================

  const urduAvailable = translationLanguages.some(
    (language) => language.id === "ur" && language.available,
  );

  const orderedTranslations = sortSources(translations, DEFAULT_TRANSLATION_ID);

  const orderedTafseers = sortSources(tafseerSources, DEFAULT_TAFSEER_ID);

  const selectionItems =
    page === "translation" ? orderedTranslations : orderedTafseers;

  const defaultSourceId =
    page === "translation" ? DEFAULT_TRANSLATION_ID : DEFAULT_TAFSEER_ID;

  const defaultSourceAvailable = selectionItems.some(
    (source) => source.id === defaultSourceId && source.available,
  );

  const resetDisabled =
    !defaultSourceAvailable || (page === "translation" && !urduAvailable);

  // ========================================
  // SELECT TRANSLATION OR TAFSEER
  // ========================================

  const handleSelection = (item: ReaderSourceOption) => {
    if (!item.available) return;

    if (page === "translation") {
      onSelectTranslation(item.id);
      return;
    }

    if (page === "tafseer") {
      onSelectTafseer(item.id);
    }
  };

  // ========================================
  // SELECT ENGLISH INTERNATIONAL
  // ========================================

  const handleSelectEnglish = () => {
    if (!englishAvailable) return;

    if (onSelectEnglish) {
      onSelectEnglish();
      return;
    }

    if (setTranslation(DEFAULT_ENGLISH_TRANSLATION_ID)) {
      handleClose();
    }
  };

  // ========================================
  // INDEPENDENT DEFAULT RESET
  // ========================================

  const handleSetDefault = () => {
    if (resetDisabled) return;

    if (page === "translation") {
      if (onResetTranslation) {
        onResetTranslation();
      } else {
        onSelectTranslation(DEFAULT_TRANSLATION_ID);
      }

      return;
    }

    if (page === "tafseer") {
      if (onResetTafseer) {
        onResetTafseer();
      } else {
        onSelectTafseer(DEFAULT_TAFSEER_ID);
      }
    }
  };

  // ========================================
  // SHARE ACTIONS
  // ========================================

  const handleAction = (action: AyahShareAction) => {
    if (!onAction) return;

    void onAction(action);
  };

  // ========================================
  // POPUP TITLES
  // ========================================

  const titles: Record<ModalPage, { english: string; urdu: string }> = {
    options: {
      english: "Reader Settings",
      urdu: "ترتیبات",
    },

    translation: {
      english: "Select Translation",
      urdu: "ترجمہ منتخب کریں",
    },

    tafseer: {
      english: "Select Tafseer",
      urdu: "تفسیر منتخب کریں",
    },

    actions: {
      english: "Ayah Options",
      urdu: "آیت کے اختیارات",
    },
  };

  // ========================================
  // REUSABLE ACTION ROW
  // ========================================

  const renderAction = (
    title: string,
    icon: IconName,
    onPress: () => void,
    color: string = colors.primary,
    disabled = false,
  ) => (
    <Pressable
      disabled={disabled}
      style={({ pressed }) => [
        styles.optionRow,
        pressed && styles.pressedRow,
        disabled && styles.disabledRow,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
    >
      <View style={styles.optionIcon}>
        <Ionicons name={icon} size={23} color={color} />
      </View>

      <Text style={styles.optionTitle}>{title}</Text>

      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </Pressable>
  );

  // ========================================
  // SOURCE SELECTION ROW
  // ========================================

  const renderSource = (item: ReaderSourceOption) => {
    const isTafseer = page === "tafseer";

    const isSelected =
      item.available &&
      (isTafseer
        ? selectedTafseerId === item.id
        : translationLanguage === "ur" && selectedTranslationId === item.id);

    const isDefault = item.id === defaultSourceId;

    return (
      <Pressable
        key={item.id}
        disabled={!item.available}
        onPress={() => handleSelection(item)}
        style={({ pressed }) => [
          styles.selectionRow,
          isTafseer && styles.tafseerSelectionRow,
          isSelected && styles.selectedRow,
          !item.available && styles.disabledRow,
          pressed && styles.pressedRow,
        ]}
        accessibilityRole="radio"
        accessibilityLabel={
          item.author ? `${item.name} — ${item.author}` : item.name
        }
        accessibilityState={{
          checked: isSelected,
          disabled: !item.available,
        }}
      >
        <View
          style={[
            styles.selectionCircle,
            isSelected && styles.selectionCircleActive,
          ]}
        >
          {isSelected && (
            <Ionicons name="checkmark" size={13} color={selectedCheckColor} />
          )}
        </View>

        <View style={styles.selectionContent}>
          {isTafseer ? (
            <View style={styles.tafseerNameRow}>
              <View style={styles.tafseerBookColumn}>
                <Text
                  style={[
                    styles.tafseerBookName,
                    isSelected && styles.selectedText,
                  ]}
                >
                  {item.name}
                </Text>

                {isDefault && (
                  <Text style={styles.tafseerDefaultLabel}>Default</Text>
                )}
              </View>

              {item.author && (
                <Text
                  style={[
                    styles.tafseerAuthorName,
                    isSelected && styles.selectedText,
                  ]}
                >
                  {item.author}
                </Text>
              )}
            </View>
          ) : (
            <>
              <View style={styles.sourceNameRow}>
                <Text
                  style={[
                    styles.selectionName,
                    isSelected && styles.selectedText,
                  ]}
                >
                  {item.name}
                </Text>
              </View>

              {isDefault && <Text style={styles.defaultLabel}>Default</Text>}
            </>
          )}

          {!item.available && (
            <View style={styles.availabilityRow}>
              <Text style={styles.availabilityText}>Not available yet</Text>

              <Text style={styles.availabilityUrdu}>ابھی دستیاب نہیں</Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  // ========================================
  // ENGLISH INTERNATIONAL ROW
  // ========================================

  const renderEnglishTranslation = () => (
    <Pressable
      disabled={!englishAvailable}
      onPress={handleSelectEnglish}
      accessibilityRole="radio"
      accessibilityLabel="English International"
      accessibilityState={{
        checked: englishSelected,
        disabled: !englishAvailable,
      }}
      style={({ pressed }) => [
        styles.selectionRow,
        englishSelected && styles.selectedRow,
        !englishAvailable && styles.disabledRow,
        pressed && styles.pressedRow,
      ]}
    >
      <View
        style={[
          styles.selectionCircle,
          englishSelected && styles.selectionCircleActive,
        ]}
      >
        {englishSelected && (
          <Ionicons name="checkmark" size={13} color={selectedCheckColor} />
        )}
      </View>

      <View style={styles.selectionContent}>
        <Text
          style={[
            styles.englishSourceName,
            {
              textAlign: "right",
              writingDirection: "ltr",
              lineHeight: 35,
              fontSize: 16,
            },
            englishSelected && styles.selectedText,
          ]}
        >
          {englishSource?.name ?? "English International"}
        </Text>

        {!englishAvailable && (
          <View style={styles.availabilityRow}>
            <Text style={styles.availabilityText}>Not available yet</Text>

            <Text style={styles.availabilityUrdu}>ابھی دستیاب نہیں</Text>
          </View>
        )}
      </View>
    </Pressable>
  );

  // ========================================
  // MODAL UI
  // ========================================

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleBack}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={handleClose}
          accessible={false}
        />

        <View
          style={[
            styles.sheet,
            page === "translation" && styles.translationSheet,
            page === "tafseer" && styles.tafseerSheet,
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.handle} />

          {/* MODAL HEADER */}

          <View style={styles.header}>
            {!mode && page !== "options" && (
              <Pressable
                style={styles.backButton}
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
              >
                <Ionicons
                  name="arrow-back-outline"
                  size={21}
                  color={colors.primary}
                />
              </Pressable>
            )}

            <View style={styles.headerTitles}>
              <Text style={styles.title}>{titles[page].english}</Text>

              <Text style={styles.urduTitle}>{titles[page].urdu}</Text>
            </View>

            <Pressable
              style={styles.closeButton}
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close options"
            >
              <Ionicons name="close-outline" size={23} color={colors.primary} />
            </Pressable>
          </View>

          {/* AYAH REFERENCE */}

          {!isGlobal && ayahReference && (
            <View style={styles.referenceCard}>
              <Text style={styles.referenceEnglish}>
                Ayah · {ayahReference}
              </Text>
            </View>
          )}

          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* TRANSLATION AND TAFSEER SOURCES */}

            {(page === "translation" || page === "tafseer") && (
              <>
                {selectionItems.map(renderSource)}

                {selectionItems.length === 0 && (
                  <Text style={styles.footerNote}>
                    No sources are available yet.
                  </Text>
                )}

                {/* ENGLISH INTERNATIONAL */}

                {page === "translation" && renderEnglishTranslation()}

                {/* SET TO DEFAULT */}

                <Pressable
                  disabled={resetDisabled}
                  onPress={handleSetDefault}
                  accessibilityRole="button"
                  accessibilityLabel="Set to Default"
                  accessibilityState={{
                    disabled: resetDisabled,
                  }}
                  style={({ pressed }) => [
                    styles.resetButton,
                    pressed && styles.pressedRow,
                    resetDisabled && styles.disabledRow,
                  ]}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={19}
                    color={colors.primary}
                  />

                  <Text style={styles.resetText}>Set to Default</Text>
                </Pressable>
              </>
            )}

            {/* COPY AND SHARE ACTIONS */}

            {page === "actions" && (
              <>
                {renderAction(
                  "Copy Ayah & Translation",
                  "copy-outline",
                  () => handleAction("copy"),
                  colors.primary,
                  !onAction,
                )}

                <View style={styles.divider} />

                {renderAction(
                  "Share on WhatsApp",
                  "logo-whatsapp",
                  () => handleAction("whatsapp"),
                  appearance === "dark" ? "#70D9A2" : "#168A50",
                  !onAction,
                )}

                <View style={styles.divider} />

                {renderAction(
                  "Share on Facebook",
                  "logo-facebook",
                  () => handleAction("facebook"),
                  appearance === "dark" ? "#83B6FF" : "#1877F2",
                  !onAction,
                )}

                <View style={styles.divider} />

                {renderAction(
                  "More sharing options",
                  "share-social-outline",
                  () => handleAction("share"),
                  colors.primary,
                  !onAction,
                )}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
