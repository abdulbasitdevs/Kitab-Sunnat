import { useQuranSession } from "../QuranSessionContext";

import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { formatTafseerText } from "../formatTafseerText";
import {
  DEFAULT_READER_DISPLAY_PREFERENCES,
  scaleReaderText,
} from "../readerDisplayPreferences";

import { memo } from "react";

import { ActivityIndicator, Pressable, Text, View } from "react-native";

import type { QuranAyah } from "../../../database/repositories/quranRepository";

import type { TafseerNote } from "../../../database/repositories/tafseerRepository";

import {
  DEFAULT_READER_APPEARANCE,
  getReaderAppearanceColors,
  type ReaderAppearance,
} from "../readerAppearance";

import { getAyahCardStyles } from "./AyahCard.styles";

// ==========================================
// AYAH CARD TYPES
// ==========================================

export type AyahOptionsMode = "tafseer" | "translation" | "actions";

type AyahCardProps = {
  ayah: QuranAyah;

  appearance?: ReaderAppearance;

  urduTranslation?: string | null;

  englishTranslation?: string | null;

  tafseerNotes?: readonly TafseerNote[];

  tafseerLoading?: boolean;

  tafseerError?: string;

  tafseerVisible?: boolean;

  tafseerAvailable?: boolean;

  onOpenOptions: (ayah: QuranAyah, mode: AyahOptionsMode) => void;

  onToggleTafseer: (ayah: QuranAyah) => void;

  onRetryTafseer?: () => void;
};

// ==========================================
// BUTTON TOUCH AREA
// ==========================================

const BUTTON_HIT_SLOP = {
  top: 8,
  bottom: 8,
  left: 3,
  right: 3,
};

// ==========================================
// AYAH CARD
// ==========================================

function AyahCard({
  ayah,

  appearance = DEFAULT_READER_APPEARANCE,

  urduTranslation,
  englishTranslation,

  tafseerNotes = [],
  tafseerLoading = false,
  tafseerError = "",

  tafseerVisible = false,
  tafseerAvailable = false,

  onOpenOptions,
  onToggleTafseer,
  onRetryTafseer,
}: AyahCardProps) {
  // ========================================
  // CURRENT READING APPEARANCE
  // ========================================

  const colors = getReaderAppearanceColors(appearance);

  const styles = getAyahCardStyles(appearance);

  // ========================================
  // SHARED READER DISPLAY SETTINGS
  // ========================================

  const { displayPreferences } = useQuranSession();

  const {
    showArabic,
    showTranslation,
    arabicFontSize,
    translationFontSize,
    tafseerFontSize,
  } = displayPreferences;

  // ========================================
  // DYNAMIC READING FONT SIZES
  // ========================================

  const arabicTextSize = scaleReaderText(
    30,
    65,
    arabicFontSize,
    DEFAULT_READER_DISPLAY_PREFERENCES.arabicFontSize,
  );

  const urduTextSize = scaleReaderText(
    18,
    42,
    translationFontSize,
    DEFAULT_READER_DISPLAY_PREFERENCES.translationFontSize,
  );

  const englishTextSize = scaleReaderText(
    16,
    28,
    translationFontSize,
    DEFAULT_READER_DISPLAY_PREFERENCES.translationFontSize,
  );

  const tafseerTextSize = scaleReaderText(
    17,
    40,
    tafseerFontSize,
    DEFAULT_READER_DISPLAY_PREFERENCES.tafseerFontSize,
  );

  const tafseerReferenceSize = scaleReaderText(
    15,
    34,
    tafseerFontSize,
    DEFAULT_READER_DISPLAY_PREFERENCES.tafseerFontSize,
  );

  // ========================================
  // CONTENT AVAILABILITY
  // ========================================

  const hasUrduTranslation =
    typeof urduTranslation === "string" && urduTranslation.trim().length > 0;

  const hasEnglishTranslation =
    typeof englishTranslation === "string" &&
    englishTranslation.trim().length > 0;

  const hasTafseerNotes = tafseerNotes.length > 0;

  // ========================================
  // AYAH CARD UI
  // ========================================

  return (
    <View style={styles.card}>
      {/* AYAH HEADER */}

      <View style={styles.header}>
        {/* LEFT SIDE ACTIONS */}

        <View style={styles.headerLeft}>
          {/* AYAH NUMBER */}

          <View style={styles.ayahNumberBadge}>
            <Text style={styles.ayahNumber}>{ayah.ayah_number}</Text>
          </View>

          {/* TAFSEER SELECTION */}

          <Pressable
            style={({ pressed }) => [
              styles.sourceButton,

              pressed && styles.buttonPressed,
            ]}
            hitSlop={BUTTON_HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel="Select Tafseer"
            onPress={() => onOpenOptions(ayah, "tafseer")}
          >
            <Text style={styles.sourceButtonText}>Tafseer</Text>
          </Pressable>

          {/* TRANSLATION SELECTION */}

          <Pressable
            style={({ pressed }) => [
              styles.sourceButton,

              pressed && styles.buttonPressed,
            ]}
            hitSlop={BUTTON_HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel="Select Translation"
            onPress={() => onOpenOptions(ayah, "translation")}
          >
            <Text style={styles.sourceButtonText}>Translation</Text>
          </Pressable>
        </View>

        {/* RIGHT SIDE ACTIONS */}

        <View style={styles.headerActions}>
          <Text style={styles.reference}>
            {ayah.surah_id}:{ayah.ayah_number}
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.menuButton,

              pressed && styles.buttonPressed,
            ]}
            hitSlop={BUTTON_HIT_SLOP}
            onPress={() => onOpenOptions(ayah, "actions")}
            accessibilityRole="button"
            accessibilityLabel={`Options for Ayah ${ayah.ayah_number}`}
          >
            <MaterialCommunityIcons
              name="dots-vertical"
              size={22}
              color={colors.primary}
            />
          </Pressable>
        </View>
      </View>
      {/* ORIGINAL ARABIC QURAN */}

      {showArabic && (
        <Text style={[styles.arabicText, arabicTextSize]} selectable>
          {ayah.text_arabic}
        </Text>
      )}

      {/* URDU TRANSLATION */}

      {showTranslation && hasUrduTranslation && (
        <>
          {showArabic && <View style={styles.divider} />}

          <Text style={[styles.urduTranslation, urduTextSize]} selectable>
            {urduTranslation}
          </Text>
        </>
      )}
      {/* ENGLISH TRANSLATION */}

      {showTranslation && hasEnglishTranslation && (
        <>
          {(showArabic || hasUrduTranslation) && (
            <View style={styles.divider} />
          )}

          <Text style={[styles.englishTranslation, englishTextSize]} selectable>
            {englishTranslation}
          </Text>
        </>
      )}

      {/* COMPACT TAFSEER TOGGLE */}

      {tafseerAvailable && (
        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.tafseerButton,

              tafseerVisible && styles.tafseerButtonActive,

              pressed && styles.buttonPressed,
            ]}
            hitSlop={BUTTON_HIT_SLOP}
            onPress={() => onToggleTafseer(ayah)}
            accessibilityRole="button"
            accessibilityLabel={
              tafseerVisible ? "Hide Tafseer" : "Show Tafseer"
            }
            accessibilityState={{
              expanded: tafseerVisible,
            }}
          >
            <MaterialCommunityIcons
              name={tafseerVisible ? "book-open-variant" : "book-outline"}
              size={15}
              color={colors.buttonText}
            />

            <Text style={styles.tafseerButtonText}>
              {tafseerVisible ? "Hide Tafseer" : "Show Tafseer"}
            </Text>
          </Pressable>
        </View>
      )}

      {/* EXPANDABLE TAFSEER */}

      {tafseerAvailable && tafseerVisible && (
        <View style={styles.tafseerContainer}>
          {/* LOADING STATE */}

          {tafseerLoading ? (
            <View style={styles.tafseerStatus}>
              <ActivityIndicator size="small" color={colors.primary} />

              <Text style={styles.tafseerLoadingText}>Loading Tafseer...</Text>
            </View>
          ) : tafseerError ? (
            /* ERROR STATE */

            <View style={styles.tafseerStatus}>
              <Text style={styles.tafseerErrorText}>
                Unable to load Tafseer.
              </Text>

              {onRetryTafseer && (
                <Pressable
                  style={[styles.tafseerButton, styles.tafseerRetryButton]}
                  hitSlop={BUTTON_HIT_SLOP}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading Tafseer"
                  onPress={onRetryTafseer}
                >
                  <MaterialCommunityIcons
                    name="refresh"
                    size={18}
                    color={colors.primary}
                  />

                  <Text style={styles.tafseerButtonText}>Try Again</Text>
                </Pressable>
              )}
            </View>
          ) : hasTafseerNotes ? (
            /* ORIGINAL TAFSEER NOTES */

            tafseerNotes.map((note, index) => (
              <View
                key={`${note.sourceId}:${note.ayahId}:${note.noteId}`}
                style={styles.tafseerNote}
              >
                {index > 0 && <View style={styles.tafseerDivider} />}

                {note.referenceLabel ? (
                  <Text
                    style={[styles.tafseerReference, tafseerReferenceSize]}
                    selectable
                  >
                    {"حاشیہ نمبر "}
                    {note.referenceLabel}
                  </Text>
                ) : null}

                <Text style={[styles.tafseerText, tafseerTextSize]} selectable>
                  {formatTafseerText(note.text)}
                </Text>
              </View>
            ))
          ) : (
            /* NO DIRECT TAFSEER NOTE */

            <Text style={styles.unavailableText}>
              اس آیت کے لیے منتخب مفسر کی تفسیر دستیاب نہیں ہے۔
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

export default memo(AyahCard);
