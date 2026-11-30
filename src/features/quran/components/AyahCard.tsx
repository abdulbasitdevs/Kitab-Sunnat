import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { memo } from "react";

import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { BrandColors } from "../../../constants/theme";

import type { QuranAyah } from "../../../database/repositories/quranRepository";

import type { TafseerNote } from "../../../database/repositories/tafseerRepository";

import { styles } from "./AyahCard.styles";

type AyahCardProps = {
  ayah: QuranAyah;

  urduTranslation?: string | null;
  englishTranslation?: string | null;

  tafseerNotes?: readonly TafseerNote[];
  tafseerLoading?: boolean;
  tafseerError?: string;

  tafseerVisible?: boolean;
  tafseerAvailable?: boolean;

  onOpenOptions: (ayah: QuranAyah) => void;

  onToggleTafseer: (ayah: QuranAyah) => void;

  onRetryTafseer?: () => void;
};

function AyahCard({
  ayah,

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
  const hasUrduTranslation =
    typeof urduTranslation === "string" && urduTranslation.trim().length > 0;

  const hasEnglishTranslation =
    typeof englishTranslation === "string" &&
    englishTranslation.trim().length > 0;

  const hasTafseerNotes = tafseerNotes.length > 0;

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
          {tafseerLoading ? (
            <View style={styles.tafseerStatus}>
              <ActivityIndicator size="small" color={BrandColors.primary} />

              <Text style={styles.tafseerLoadingText}>Loading Tafseer...</Text>
            </View>
          ) : tafseerError ? (
            <View style={styles.tafseerStatus}>
              <Text style={styles.tafseerErrorText}>
                Unable to load Tafseer.
              </Text>

              {onRetryTafseer && (
                <Pressable
                  style={[styles.tafseerButton, styles.tafseerRetryButton]}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading Tafseer"
                  onPress={(event) => {
                    event.stopPropagation();

                    onRetryTafseer();
                  }}
                >
                  <MaterialCommunityIcons
                    name="refresh"
                    size={18}
                    color={BrandColors.primary}
                  />

                  <Text style={styles.tafseerButtonText}>Try Again</Text>
                </Pressable>
              )}
            </View>
          ) : hasTafseerNotes ? (
            tafseerNotes.map((note, index) => (
              <View
                key={`${note.sourceId}:${note.ayahId}:${note.noteId}`}
                style={styles.tafseerNote}
              >
                {index > 0 && <View style={styles.tafseerDivider} />}

                {note.referenceLabel ? (
                  <Text style={styles.tafseerReference} selectable>
                    {"حاشیہ نمبر "}
                    {note.referenceLabel}
                  </Text>
                ) : null}

                <Text style={styles.tafseerText} selectable>
                  {note.text}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.unavailableText}>
              اس آیت کے لیے براہ راست تفسیری حاشیہ موجود نہیں ہے۔
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

export default memo(AyahCard);
