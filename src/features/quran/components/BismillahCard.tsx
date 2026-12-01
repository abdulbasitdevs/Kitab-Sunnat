import { Text, View } from "react-native";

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
  // BISMILLAH CARD UI
  // ========================================

  return (
    <View style={styles.container}>
      {/* ORIGINAL ARABIC BISMILLAH */}

      <Text style={styles.arabicText}>{arabicText}</Text>

      {/* SELECTED TRANSLATION */}

      {translation ? (
        <Text
          style={[
            styles.translationText,

            translationLanguage === "ur"
              ? styles.urduTranslation
              : styles.englishTranslation,
          ]}
        >
          {translation}
        </Text>
      ) : null}
    </View>
  );
}
