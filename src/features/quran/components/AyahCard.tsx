import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { memo } from "react";
import { Pressable, Text, View } from "react-native";

import { BrandColors } from "../../../constants/theme";
import type { QuranAyah } from "../../../database/repositories/quranRepository";

import { styles } from "./AyahCard.styles";

type AyahCardProps = {
  ayah: QuranAyah;

  urduTranslation?: string | null;
  englishTranslation?: string | null;

  tafseerText?: string | null;
  tafseerVisible?: boolean;
  tafseerAvailable?: boolean;

  onOpenOptions: (ayah: QuranAyah) => void;
  onToggleTafseer: (ayah: QuranAyah) => void;
};

function AyahCard({
  ayah,
  urduTranslation,
  englishTranslation,
  tafseerText,
  tafseerVisible = false,
  tafseerAvailable = false,
  onOpenOptions,
  onToggleTafseer,
}: AyahCardProps) {
  const hasUrduTranslation =
    typeof urduTranslation === "string" && urduTranslation.trim().length > 0;

  const hasEnglishTranslation =
    typeof englishTranslation === "string" &&
    englishTranslation.trim().length > 0;

  const hasTafseer =
    typeof tafseerText === "string" && tafseerText.trim().length > 0;

  const handleOpenOptions = () => {
    onOpenOptions(ayah);
  };

  return (
    <Pressable
      style={styles.card}
      onPress={handleOpenOptions}
      onLongPress={handleOpenOptions}
      delayLongPress={500}
      accessible={false}
    >
      {/* AYAH HEADER */}

      <View style={styles.header}>
        <View style={styles.ayahNumberBadge}>
          <Text style={styles.ayahNumber}>{ayah.ayah_number}</Text>
        </View>

        <View style={styles.headerActions}>
          <Text style={styles.reference}>
            {ayah.surah_id}:{ayah.ayah_number}
          </Text>

          <Pressable
            style={styles.menuButton}
            onPress={(event) => {
              event.stopPropagation();
              handleOpenOptions();
            }}
            accessibilityRole="button"
            accessibilityLabel={`Options for Ayah ${ayah.ayah_number}`}
          >
            <MaterialCommunityIcons
              name="dots-vertical"
              size={24}
              color={BrandColors.primary}
            />
          </Pressable>
        </View>
      </View>

      {/* ORIGINAL ARABIC QURAN */}

      <Text style={styles.arabicText} selectable>
        {ayah.text_arabic}
      </Text>

      {/* URDU TRANSLATION */}

      {hasUrduTranslation && (
        <>
          <View style={styles.divider} />

          <Text style={styles.urduTranslation} selectable>
            {urduTranslation}
          </Text>
        </>
      )}

      {/* ENGLISH TRANSLATION */}

      {hasEnglishTranslation && (
        <>
          <View style={styles.divider} />

          <Text style={styles.englishTranslation} selectable>
            {englishTranslation}
          </Text>
        </>
      )}

      {/* TAFSEER TOGGLE */}

      {tafseerAvailable && (
        <View style={styles.actions}>
          <Pressable
            style={[
              styles.tafseerButton,
              tafseerVisible && styles.tafseerButtonActive,
            ]}
            onPress={(event) => {
              event.stopPropagation();
              onToggleTafseer(ayah);
            }}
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
              size={18}
              color={BrandColors.primary}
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
          {hasTafseer ? (
            <Text style={styles.tafseerText} selectable>
              {tafseerText}
            </Text>
          ) : (
            <Text style={styles.unavailableText}>
              Tafseer is unavailable for this Ayah.
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

export default memo(AyahCard);
