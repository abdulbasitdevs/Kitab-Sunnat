import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { BrandColors } from "../../../constants/theme";
import { useQuranSession } from "../QuranSessionContext";
import { styles } from "./AyahOptionsModal.styles";

export type ReaderSourceOption = {
  id: string;
  name: string;
  author?: string;
  available: boolean;
};
type ModalPage = "options" | "translation" | "tafseer";

type AyahOptionsModalProps = {
  visible: boolean;
  scope?: "ayah" | "global";
  ayahReference?: string;

  translations: ReaderSourceOption[];

  selectedTranslationId: string;
  selectedTafseerId: string;

  onClose: () => void;
  onSelectTranslation: (id: string) => void;
  onSelectTafseer: (id: string) => void;
  onReset: () => void;
};

export default function AyahOptionsModal({
  visible,
  scope = "ayah",
  translations,
  selectedTranslationId,
  selectedTafseerId,
  onClose,
  onSelectTranslation,
  onSelectTafseer,
  onReset,
}: AyahOptionsModalProps) {
  const {
    translationLanguage,
    translationLanguages,
    setTranslationLanguage,
    tafseerVisible,
    tafseerSources,
    hideTafseer,
  } = useQuranSession();
  const [page, setPage] = useState<ModalPage>("options");

  const isGlobal = scope === "global";

  useEffect(() => {
    if (!visible) {
      setPage("options");
    }
  }, [visible]);

  const handleBack = () => {
    if (page !== "options") {
      setPage("options");
    } else {
      onClose();
    }
  };

  const handleClose = () => {
    setPage("options");
    onClose();
  };

  const handleSelection = (item: ReaderSourceOption) => {
    if (!item.available) return;

    if (page === "translation") {
      onSelectTranslation(item.id);
    } else if (page === "tafseer") {
      onSelectTafseer(item.id);
    }
  };

  const handleReset = () => {
    onReset();
  };

  // Keep headings on the source selection pages only.
  const title =
    page === "translation" ? "Select Translation" : "Select Tafseer";
  const urduTitle =
    page === "translation" ? "ترجمہ منتخب کریں" : "تفسیر منتخب کریں";

  const selectionItems = page === "translation" ? translations : tafseerSources;

  const selectedId =
    page === "translation"
      ? selectedTranslationId
      : tafseerVisible
        ? selectedTafseerId
        : null;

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
          style={[styles.sheet, compactStyles.sheet]}
          accessibilityViewIsModal
        >
          <View style={[styles.handle, compactStyles.handle]} />

          {/* MODAL HEADER */}

          <View
            style={[styles.header, page === "options" && compactStyles.header]}
          >
            {page !== "options" ? (
              <Pressable
                style={styles.backButton}
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
              >
                <Ionicons
                  name="arrow-back-outline"
                  size={22}
                  color={BrandColors.primary}
                />
              </Pressable>
            ) : null}

            {page !== "options" && (
              <View style={styles.headerTitles}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.urduTitle}>{urduTitle}</Text>
              </View>
            )}

            <Pressable
              style={styles.closeButton}
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close options"
            >
              <Ionicons
                name="close-outline"
                size={24}
                color={BrandColors.primary}
              />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {page === "options" ? (
              <>
                {/* TRANSLATION LANGUAGE */}
                <View style={languageStyles.container}>
                  <View style={languageStyles.buttons}>
                    {[...translationLanguages]
                      .sort((a, b) =>
                        a.id === b.id ? 0 : a.id === "en" ? -1 : 1,
                      )
                      .map((language) => {
                        const selected =
                          language.available &&
                          translationLanguage === language.id;
                        const disabled = !language.available;
                        return (
                          <Pressable
                            key={language.id}
                            disabled={disabled}
                            onPress={() => {
                              const success = setTranslationLanguage(
                                language.id,
                              );
                              if (success && language.id === "en") {
                                handleClose();
                              }
                            }}
                            accessibilityRole="radio"
                            accessibilityLabel={language.name}
                            accessibilityState={{ checked: selected, disabled }}
                            style={[
                              languageStyles.button,
                              selected && languageStyles.selected,
                              disabled && languageStyles.disabled,
                            ]}
                          >
                            <Text
                              style={[
                                languageStyles.label,
                                selected && languageStyles.selectedLabel,
                              ]}
                            >
                              {language.id === "ur" ? "Urdu · اردو" : "English"}
                            </Text>
                            {disabled && (
                              <Text style={languageStyles.note}>
                                Not available yet
                              </Text>
                            )}
                          </Pressable>
                        );
                      })}
                  </View>
                </View>
                <View style={styles.divider} />

                {/* TRANSLATION OPTION — Urdu scholar selection only */}
                {translationLanguage === "ur" && (
                  <>
                    <Pressable
                      style={({ pressed }) => [
                        styles.optionRow,
                        pressed && styles.pressedRow,
                      ]}
                      onPress={() => setPage("translation")}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isGlobal ? "Default Translation" : "Change Translation"
                      }
                    >
                      <View style={[styles.optionIcon, styles.translationIcon]}>
                        <Ionicons
                          name="language-outline"
                          size={25}
                          color={BrandColors.primary}
                        />
                      </View>

                      <View style={styles.optionContent}>
                        <Text style={styles.optionTitle}>
                          {isGlobal
                            ? "Default Translation"
                            : "Change Translation"}
                        </Text>

                        <Text style={styles.optionUrdu}>
                          {isGlobal ? "بنیادی ترجمہ" : "ترجمہ تبدیل کریں"}
                        </Text>
                      </View>

                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color={BrandColors.muted}
                      />
                    </Pressable>

                    <View style={styles.divider} />
                  </>
                )}

                {/* TAFSEER OPTION */}

                <Pressable
                  style={({ pressed }) => [
                    styles.optionRow,
                    pressed && styles.pressedRow,
                  ]}
                  onPress={() => setPage("tafseer")}
                  accessibilityRole="button"
                  accessibilityLabel="Select Tafseer"
                >
                  <View style={[styles.optionIcon, styles.tafseerIcon]}>
                    <Ionicons name="book-outline" size={25} color="#967523" />
                  </View>

                  <View style={styles.optionContent}>
                    <Text style={styles.optionTitle}>Select Tafseer</Text>

                    <Text style={styles.optionUrdu}>تفسیر منتخب کریں</Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={BrandColors.muted}
                  />
                </Pressable>

                <View style={styles.divider} />

                {tafseerVisible && (
                  <>
                    <Pressable
                      style={({ pressed }) => [
                        styles.optionRow,
                        pressed && styles.pressedRow,
                      ]}
                      onPress={() => {
                        hideTafseer();
                        handleClose();
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Hide Tafseer"
                    >
                      <View style={[styles.optionIcon, styles.tafseerIcon]}>
                        <Ionicons
                          name="eye-off-outline"
                          size={25}
                          color="#967523"
                        />
                      </View>
                      <View style={styles.optionContent}>
                        <Text style={styles.optionTitle}>Hide Tafseer</Text>
                        <Text style={styles.optionUrdu}>تفسیر چھپائیں</Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color={BrandColors.muted}
                      />
                    </Pressable>
                    <View style={styles.divider} />
                  </>
                )}

                {/* RESET TO DEFAULT */}

                <Pressable
                  style={({ pressed }) => [
                    styles.optionRow,
                    pressed && styles.pressedRow,
                  ]}
                  onPress={handleReset}
                  accessibilityRole="button"
                  accessibilityLabel="Reset to Default"
                >
                  <View style={[styles.optionIcon, styles.resetIcon]}>
                    <Ionicons
                      name="refresh-outline"
                      size={24}
                      color={BrandColors.muted}
                    />
                  </View>

                  <View style={styles.optionContent}>
                    <Text style={styles.optionTitle}>Reset to Default</Text>

                    <Text style={styles.optionUrdu}>اصل ترتیبات بحال کریں</Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={BrandColors.muted}
                  />
                </Pressable>
              </>
            ) : (
              <>
                {/* TRANSLATION OR TAFSEER LIST */}

                {selectionItems.map((item) => {
                  const isSelected = item.id === selectedId && item.available;
                  const isTafseer = page === "tafseer";

                  return (
                    <Pressable
                      key={item.id}
                      disabled={!item.available}
                      onPress={() => handleSelection(item)}
                      style={[
                        styles.selectionRow,
                        !item.available && styles.disabledRow,
                        isSelected && styles.selectedRow,
                      ]}
                      accessibilityRole="radio"
                      accessibilityLabel={
                        item.author
                          ? `${item.name} — ${item.author}`
                          : item.name
                      }
                      accessibilityState={{
                        checked: isSelected,
                        disabled: !item.available,
                      }}
                    >
                      {/* SELECTION CIRCLE */}

                      <View
                        style={[
                          styles.selectionCircle,
                          isSelected && styles.selectionCircleActive,
                        ]}
                      />

                      <View style={styles.selectionContent}>
                        {/* BOOK AND AUTHOR NAMES */}

                        <View style={styles.sourceNameRow}>
                          <Text
                            style={[
                              styles.selectionName,
                              isTafseer
                                ? styles.tafseerBookName
                                : styles.translatorName,
                              isSelected && styles.selectedText,
                            ]}
                          >
                            {item.name}
                          </Text>

                          {isTafseer && item.author && (
                            <Text style={styles.authorName}>{item.author}</Text>
                          )}
                        </View>

                        {/* SOURCE AVAILABILITY */}

                        {!item.available && (
                          <View style={styles.availabilityRow}>
                            <Text style={styles.availabilityText}>
                              Not available yet
                            </Text>

                            <Text style={styles.availabilityUrdu}>
                              ابھی دستیاب نہیں
                            </Text>
                          </View>
                        )}
                      </View>
                    </Pressable>
                  );
                })}

                {selectionItems.length === 0 && (
                  <Text style={styles.footerNote}>
                    No sources are available yet.
                  </Text>
                )}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const languageStyles = StyleSheet.create({
  container: { paddingTop: 0, paddingBottom: 12, paddingHorizontal: 8 },
  buttons: { flexDirection: "row", gap: 10 },
  button: {
    flex: 1,
    minHeight: 52,
    padding: 10,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BrandColors.white,
  },
  selected: {
    backgroundColor: BrandColors.lightGreen,
    borderColor: BrandColors.primary,
  },
  disabled: { opacity: 0.55 },
  label: { color: BrandColors.primary, fontSize: 15, fontWeight: "600" },
  selectedLabel: { color: BrandColors.primary },
  note: { color: BrandColors.muted, fontSize: 11, marginTop: 4 },
});

const compactStyles = StyleSheet.create({
  sheet: {
    marginBottom: 16,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  handle: {
    marginBottom: 6,
  },
  header: {
    justifyContent: "flex-end",
    paddingBottom: 4,
    borderBottomWidth: 0,
  },
});
