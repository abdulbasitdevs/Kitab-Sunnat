import { useQuranSession } from "../QuranSessionContext";

import { Text, View } from "react-native";
import {
  DEFAULT_READER_DISPLAY_PREFERENCES,
  scaleReaderText,
} from "../readerDisplayPreferences";

import {
  DEFAULT_READER_APPEARANCE,
  type ReaderAppearance,
} from "../readerAppearance";

import { getBismillahCardStyles } from "./BismillahCard.styles";

// ==========================================
// BISMILLAH CARD PROPS
// ==========================================

type BismillahCardProps = {
  arabicText: string;

  translation?: string | null;

  translationLanguage?: "ur" | "en";

  appearance?: ReaderAppearance;
};

// ==========================================
// BISMILLAH CARD
// ==========================================

export default function BismillahCard({
  arabicText,

  translation,

  translationLanguage = "ur",

  appearance = DEFAULT_READER_APPEARANCE,
}: BismillahCardProps) {
  // ========================================
  // CURRENT APPEARANCE STYLES
  // ========================================

  const styles = getBismillahCardStyles(appearance);

  // ========================================
  // SHARED READER DISPLAY SETTINGS
  // ========================================

  const { displayPreferences } = useQuranSession();

  const { showArabic, showTranslation, arabicFontSize, translationFontSize } =
    displayPreferences;

  // ========================================
  // DYNAMIC BISMILLAH FONT SIZES
  // ========================================

  const arabicTextSize = scaleReaderText(
    32,
    60,
    arabicFontSize,
    DEFAULT_READER_DISPLAY_PREFERENCES.arabicFontSize,
  );

  const translationTextSize = scaleReaderText(
    17,
    translationLanguage === "ur" ? 40 : 32,
    translationFontSize,
    DEFAULT_READER_DISPLAY_PREFERENCES.translationFontSize,
  );

  // ========================================
  // CONTENT VISIBILITY
  // ========================================

  const hasVisibleArabic = showArabic && arabicText.trim().length > 0;

  const hasVisibleTranslation = showTranslation && Boolean(translation?.trim());

  // Do not render an empty Bismillah card.

  if (!hasVisibleArabic && !hasVisibleTranslation) {
    return null;
  }

  // ========================================
  // BISMILLAH CARD UI
  // ========================================
  return (
    <View style={styles.container}>
      {/* ORIGINAL ARABIC BISMILLAH */}

      {hasVisibleArabic && (
        <Text style={[styles.arabicText, arabicTextSize]}>{arabicText}</Text>
      )}

      {/* SELECTED TRANSLATION */}

      {hasVisibleTranslation && (
        <Text
          style={[
            styles.translationText,

            translationLanguage === "ur"
              ? styles.urduTranslation
              : styles.englishTranslation,

            translationTextSize,
          ]}
        >
          {translation}
        </Text>
      )}
    </View>
  );
}
