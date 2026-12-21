import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";

import {
  Linking,
  Modal,
  Platform,
  Pressable,
  Share,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { BrandColors as COLORS } from "../../../constants/theme";

import type { HadithRecord } from "../../../database/repositories/hadithRepository";

import { styles } from "./HadithCard.styles";

// ==========================================
// HADITH CARD TYPES
// ==========================================

export type HadithLanguage = "urdu" | "arabic";

type HadithCardProps = {
  hadith: HadithRecord;

  bookName: string;

  bookNameUrdu?: string;

  language?: HadithLanguage;

  gradeLabel?: string;

  isBookmarked: boolean;

  onBookmarkPress: () => void;

  onCopyPress: (text: string) => void;

  onOptionsPress: () => void;
};

// ==========================================
// HADITH CARD
// ==========================================

export default function HadithCard({
  hadith,
  bookName,
  bookNameUrdu,
  language = "urdu",
  gradeLabel,
  isBookmarked,
  onBookmarkPress,
  onCopyPress,
  onOptionsPress,
}: HadithCardProps) {
  // ========================================
  // INDIVIDUAL CARD LANGUAGE STATE
  // ========================================

  const [expandedFor, setExpandedFor] = useState<HadithLanguage | null>(null);

  const expanded = expandedFor === language;

  const isUrdu = language === "urdu";

  // ========================================
  // UNIFORM HADITH FOOTER GRADING
  // ========================================

  let footerStatus = gradeLabel;
  let footerAuthority: string | undefined;

  if ((hadith.editionId === "sunan_abu_dawood_iub" || hadith.editionId === "sunan_ibn_majah_iub" || hadith.editionId === "sunan_nasai_iub" || hadith.editionId === "jami_tirmidhi_iub") && gradeLabel) {
    if (!hadith.grade || !hadith.gradeBy) {
      footerStatus = hadith.editionId === "jami_tirmidhi_iub" ? "زیرِ تحقیق" : "دستیاب نہیں";
    } else {
      const scholarNames: Record<string, string> = {
        "الشيخ محمد ناصر الدين الألباني": "شیخ البانی",
        "الإمام أبو داود": "امام ابو داؤد",
        "الإمام ابن ماجه": "امام ابن ماجہ",
        "الإمام النسائي": "امام نسائی",
        "الإمام الترمذي": "امام ترمذی",
        "الإمام البخاري": "امام بخاری",
        "الشيخ زبير علي زئي": "شیخ زبیر علی زئی",
        "الحافظ زبير علي زئي": "حافظ زبیر علی زئی"
      };
      footerAuthority = scholarNames[hadith.gradeBy] ?? hadith.gradeBy;

      const grade = hadith.grade.trim();

      const plain = grade
        .replace(/[\u064B-\u065F\u0670]/g, "")
        .replace(/[يى]/g, "ی")
        .replace(/ك/g, "ک")
        .replace(/\s+/g, " ")
        .replace(/[.!،؛]+$/g, "")
        .trim();

      const simpleGrades = new Set([
        "إسناده صحیح",
        "إسناده حسن",
        "صحیح متواتر",
        "ضعیف الإسناد جدا",
        "ضعیف منکر",
        "منکر ضعیف",
        "ضعیف منقطع",
        "منکر جدا",
        "صحیح",
        "حسن",
        "ضعیف",
        "حسن صحیح",
        "موضوع",
        "منکر",
        "شاذ",
        "باطل",
        "مرسل",
        "موقوف",
        "مقطوع",
        "ضعیف جدا",
        "صحیح الإسناد",
        "حسن الإسناد",
        "ضعیف الإسناد",
        "صحیح لغیره",
        "حسن لغیره",
        "صحیح مقطوع",
        "صحیح موقوف",
        "حسن مقطوع",
        "ضعیف مقطوع",
        "ضعیف موقوف",
      ]);

      const direct =
        /^(?:و?هذا (?:الحدیث|حدیث)) (صحیح|حسن|ضعیف|منکر|باطل)$/.exec(plain);

      if (plain === "لیس له أصل") {
        footerStatus = "ليس له أصل";
      } else if (simpleGrades.has(plain)) {
        footerStatus = plain === "ضعیف جدا" ? "ضعیف جداً" : plain;
      } else if (direct) {
        footerStatus = direct[1];
      } else if (plain.length <= 30 && plain.split(" ").length <= 4) {
        // Preserve short qualified source judgments.
        footerStatus = grade;
      } else {
        // Preserve the full judgment in copy and share.
        // Never invent a simplified Hadith grade.
        footerStatus = hadith.editionId === "jami_tirmidhi_iub" ? grade : "تفصیلی حکم";
      }
    }
  }

  // ========================================
  // HADITH SHARE STATE
  // ========================================

  const [shareVisible, setShareVisible] = useState(false);

  const [shareNotice, setShareNotice] = useState("");

  const [shareTarget, setShareTarget] = useState<
    "facebook" | "instagram" | "tiktok" | null
  >(null);
  // ========================================
  // PRIMARY AND SECONDARY CONTENT
  // ========================================

  const primaryText = isUrdu ? hadith.urduWithoutSanad : hadith.arabicWithSanad;

  const secondaryText = isUrdu
    ? hadith.arabicWithSanad
    : hadith.urduWithoutSanad;

  const secondaryLanguage = isUrdu ? "Arabic" : "Urdu";

  // ========================================
  // TOGGLE SECONDARY LANGUAGE
  // ========================================

  const toggleLanguage = () => {
    setExpandedFor(expanded ? null : language);
  };

  // ========================================
  // COPY HADITH WITH REFERENCE
  // ========================================

  const handleCopy = () => {
    const parts = [primaryText];

    if (expanded) {
      parts.push(secondaryText);
    }

    parts.push(`Book: ${bookName}`, `Hadith No. ${hadith.hadithNumber ?? "—"}`);

    if (gradeLabel) {
      parts.push(`درجہ: ${gradeLabel}`);
    }

    onCopyPress(parts.join("\n\n"));
  };

  // ========================================
  // PREPARE HADITH SHARE CONTENT
  // ========================================

  const buildShareText = () => {
    const parts = [primaryText];

    if (expanded) {
      parts.push(secondaryText);
    }

    parts.push(
      bookNameUrdu ?? bookName,
      `Hadith No. ${hadith.hadithNumber ?? "—"}`,
    );

    if (gradeLabel) {
      parts.push(`درجہ: ${gradeLabel}`);
    }

    parts.push("Kitab o Sunnat");

    return parts.join("\n\n");
  };

  // ========================================
  // OPEN SHARE POPUP
  // ========================================

  const openSharePopup = () => {
    setShareNotice("");
    setShareTarget(null);
    setShareVisible(true);
  };

  // ========================================
  // CLOSE SHARE POPUP
  // ========================================

  const closeSharePopup = () => {
    setShareVisible(false);
    setShareNotice("");
    setShareTarget(null);
  };

  // ========================================
  // SHARE TO WHATSAPP
  // ========================================

  const shareToWhatsApp = async () => {
    setShareNotice("");
    setShareTarget(null);

    try {
      const message = encodeURIComponent(buildShareText());

      await Linking.openURL(`https://wa.me/?text=${message}`);
    } catch (cause) {
      console.error("WhatsApp sharing failed:", cause);

      setShareNotice("Unable to open WhatsApp. Please use Copy Hadith.");
    }
  };

  // ========================================
  // COPY HADITH FOR SHARING
  // ========================================

  const copyForSharing = async (
    target?: "facebook" | "instagram" | "tiktok",
  ) => {
    setShareNotice("");
    setShareTarget(null);

    try {
      const copied = await Clipboard.setStringAsync(buildShareText());

      if (!copied) {
        throw new Error("Clipboard operation failed.");
      }

      if (target === "facebook") {
        setShareTarget("facebook");

        setShareNotice("Hadith copied. Open Facebook and paste the text.");
      } else if (target === "instagram") {
        setShareTarget("instagram");

        setShareNotice("Hadith copied. Open Instagram and paste the text.");
      } else if (target === "tiktok") {
        setShareTarget("tiktok");

        setShareNotice(
          "Hadith copied. Use it in your TikTok content or caption.",
        );
      } else {
        setShareNotice("Hadith copied successfully.");
      }
    } catch (cause) {
      console.error("Hadith share copy failed:", cause);

      setShareNotice("Unable to copy Hadith.");
    }
  };

  // ========================================
  // OPEN SELECTED SOCIAL PLATFORM
  // ========================================

  const openShareTarget = async () => {
    if (!shareTarget) return;

    try {
      await Linking.openURL(
        shareTarget === "facebook"
          ? "https://www.facebook.com/"
          : shareTarget === "instagram"
            ? "https://www.instagram.com/"
            : "https://www.tiktok.com/",
      );
    } catch (cause) {
      console.error("Social platform opening failed:", cause);

      setShareNotice("Unable to open the selected platform.");
    }
  };

  // ========================================
  // SYSTEM SHARE OPTIONS
  // ========================================

  const shareWithSystem = async () => {
    setShareNotice("");
    setShareTarget(null);

    try {
      const message = buildShareText();

      if (Platform.OS === "web") {
        if (
          typeof navigator !== "undefined" &&
          typeof navigator.share === "function"
        ) {
          await navigator.share({
            title: "Kitab o Sunnat",
            text: message,
          });
        } else {
          await copyForSharing();
        }

        return;
      }

      await Share.share({
        title: "Kitab o Sunnat",
        message,
      });
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") {
        return;
      }

      console.error("Hadith sharing failed:", cause);

      setShareNotice("Sharing is unavailable. Please use Copy Hadith.");
    }
  };

  // ========================================
  // CARD CONTENT
  // ========================================

  return (
    <View style={styles.card}>
      {/* TOP RIGHT ACTION BUTTONS */}

      <View style={styles.actions}>
        {/* BOOKMARK */}

        <TouchableOpacity
          style={styles.actionButton}
          accessibilityRole="button"
          accessibilityLabel={
            isBookmarked ? "Remove Hadith bookmark" : "Bookmark Hadith"
          }
          accessibilityState={{
            selected: isBookmarked,
          }}
          activeOpacity={0.7}
          onPress={onBookmarkPress}
        >
          <MaterialCommunityIcons
            name={isBookmarked ? "bookmark" : "bookmark-outline"}
            size={24}
            color={COLORS.primary}
          />
        </TouchableOpacity>

        {/* COPY */}

        <TouchableOpacity
          style={styles.actionButton}
          accessibilityRole="button"
          accessibilityLabel="Copy Hadith"
          activeOpacity={0.7}
          onPress={handleCopy}
        >
          <MaterialCommunityIcons
            name="content-copy"
            size={21}
            color={COLORS.primary}
          />
        </TouchableOpacity>

        {/* MORE OPTIONS */}

        <TouchableOpacity
          style={styles.actionButton}
          accessibilityRole="button"
          accessibilityLabel="Hadith options"
          activeOpacity={0.7}
          onPress={onOptionsPress}
        >
          <MaterialCommunityIcons
            name="dots-vertical"
            size={24}
            color={COLORS.primary}
          />
        </TouchableOpacity>
      </View>

      {/* PRIMARY HADITH TEXT */}

      <Text selectable style={isUrdu ? styles.urduText : styles.arabicText}>
        {primaryText}
      </Text>

      {/* SHOW / HIDE SECONDARY LANGUAGE */}

      <View style={styles.languageButtonRow}>
        <TouchableOpacity
          style={styles.languageButton}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={toggleLanguage}
        >
          <Text style={styles.languageButtonText}>
            {expanded ? "Hide" : "Show"} {secondaryLanguage}
          </Text>

          <MaterialCommunityIcons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={18}
            color={COLORS.primary}
          />
        </TouchableOpacity>
      </View>

      {/* EXPANDED SECONDARY CONTENT */}

      {expanded && (
        <View style={styles.expandedContent}>
          <Text style={styles.expandedTitle}>
            {isUrdu ? "عربی متن مع سند" : "اردو ترجمہ"}
          </Text>

          <View style={styles.divider} />

          <Text selectable style={isUrdu ? styles.arabicText : styles.urduText}>
            {secondaryText}
          </Text>
        </View>
      )}

      {/* FOOTER DIVIDER */}

      <View style={styles.divider} />

      {/* =====================================
          HADITH FOOTER
      ===================================== */}

      <View style={styles.footer}>
        {/* FIRST ROW: SHARE AND BOOK NAME */}

        <View style={styles.footerRow}>
          {/* LEFT SIDE — SHARE */}

          <View style={styles.footerLeft}>
            <TouchableOpacity
              style={styles.footerShareButton}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Share Hadith"
              onPress={openSharePopup}
              hitSlop={{
                top: 4,
                bottom: 4,
                left: 6,
                right: 6,
              }}
            >
              <Text style={styles.referenceText}>Share</Text>

              <MaterialCommunityIcons
                name="share-variant-outline"
                size={17}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>

          {/* RIGHT SIDE — BOOK NAME IN URDU */}

          <View style={styles.footerRight}>
            <Text style={styles.footerBookName}>
              {bookNameUrdu ?? bookName}
            </Text>
          </View>
        </View>

        {/* SECOND ROW: HADITH NUMBER AND GRADE */}

        <View style={styles.footerRow}>
          {/* LEFT SIDE — HADITH NUMBER */}

          <View style={styles.footerLeft}>
            <Text style={styles.referenceText}>
              Hadith No. {hadith.hadithNumber ?? "—"}
            </Text>
          </View>

          {/* RIGHT SIDE — HADITH GRADE */}

          <View style={hadith.editionId === "jami_tirmidhi_iub" ? [styles.footerRight, { flexShrink: 1, minWidth: 0 }] : styles.footerRight}>
            {footerStatus ? (
              <Text style={hadith.editionId === "jami_tirmidhi_iub" ? [styles.gradeText, { flexShrink: 1, minWidth: 0 }] : styles.gradeText}>
                {"\u202Bدرجہ: "}
                {footerAuthority ? footerAuthority + " — " : ""}

                <Text
                  style={footerStatus === "صحیح" ? styles.sahihText : undefined}
                >
                  {footerStatus}
                </Text>

                {"\u202C"}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* =====================================
          HADITH SHARE POPUP
      ===================================== */}

      {shareVisible && (
        <Modal
          visible={shareVisible}
          transparent
          animationType="fade"
          onRequestClose={closeSharePopup}
        >
          <View style={styles.shareOverlay}>
            {/* POPUP BACKDROP */}

            <Pressable
              style={styles.shareBackdrop}
              onPress={closeSharePopup}
              accessibilityLabel="Close share popup"
            />

            {/* SHARE POPUP CONTENT */}

            <View style={styles.sharePopup} accessibilityViewIsModal>
              {/* POPUP HEADER */}

              <View style={styles.sharePopupHeader}>
                <Text style={styles.sharePopupTitle}>Share Hadith</Text>

                <TouchableOpacity
                  style={styles.shareCloseButton}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  onPress={closeSharePopup}
                >
                  <MaterialCommunityIcons
                    name="close"
                    size={23}
                    color={COLORS.primary}
                  />
                </TouchableOpacity>
              </View>

              {/* POPUP DESCRIPTION */}

              <Text style={styles.sharePopupDescription}>
                Share this Hadith with your friends and family.
              </Text>

              {/* SOCIAL PLATFORM OPTIONS */}

              <View style={styles.socialShareRow}>
                {/* WHATSAPP */}

                <TouchableOpacity
                  style={styles.socialShareItem}
                  accessibilityRole="button"
                  onPress={() => void shareToWhatsApp()}
                >
                  <View
                    style={[
                      styles.socialShareIcon,
                      {
                        backgroundColor: "#25D366",
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="whatsapp"
                      size={29}
                      color="#FFFFFF"
                    />
                  </View>

                  <Text style={styles.socialShareLabel}>WhatsApp</Text>
                </TouchableOpacity>

                {/* FACEBOOK */}

                <TouchableOpacity
                  style={styles.socialShareItem}
                  accessibilityRole="button"
                  onPress={() => void copyForSharing("facebook")}
                >
                  <View
                    style={[
                      styles.socialShareIcon,
                      {
                        backgroundColor: "#1877F2",
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="facebook"
                      size={29}
                      color="#FFFFFF"
                    />
                  </View>

                  <Text style={styles.socialShareLabel}>Facebook</Text>

                  <Text style={styles.socialShareHint}>Copy text</Text>
                </TouchableOpacity>
                {/* INSTAGRAM */}

                <TouchableOpacity
                  style={styles.socialShareItem}
                  accessibilityRole="button"
                  accessibilityLabel="Copy Hadith for Instagram"
                  onPress={() => void copyForSharing("instagram")}
                >
                  <View
                    style={[
                      styles.socialShareIcon,
                      {
                        backgroundColor: "#E1306C",
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="instagram"
                      size={29}
                      color="#FFFFFF"
                    />
                  </View>

                  <Text style={styles.socialShareLabel}>Instagram</Text>

                  <Text style={styles.socialShareHint}>Copy text</Text>
                </TouchableOpacity>
                {/* TIKTOK */}

                <TouchableOpacity
                  style={styles.socialShareItem}
                  accessibilityRole="button"
                  onPress={() => void copyForSharing("tiktok")}
                >
                  <View
                    style={[
                      styles.socialShareIcon,
                      {
                        backgroundColor: "#111111",
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="music-note"
                      size={29}
                      color="#FFFFFF"
                    />
                  </View>

                  <Text style={styles.socialShareLabel}>TikTok</Text>

                  <Text style={styles.socialShareHint}>Copy text</Text>
                </TouchableOpacity>
              </View>

              {/* POPUP DIVIDER */}

              <View style={styles.divider} />

              {/* COPY HADITH */}

              <TouchableOpacity
                style={styles.shareOptionButton}
                accessibilityRole="button"
                onPress={() => void copyForSharing()}
              >
                <MaterialCommunityIcons
                  name="content-copy"
                  size={20}
                  color={COLORS.primary}
                />

                <Text style={styles.shareOptionText}>Copy Hadith</Text>
              </TouchableOpacity>

              {/* MORE SHARING OPTIONS */}

              <TouchableOpacity
                style={styles.shareOptionButton}
                accessibilityRole="button"
                onPress={() => void shareWithSystem()}
              >
                <MaterialCommunityIcons
                  name="share-variant-outline"
                  size={20}
                  color={COLORS.primary}
                />

                <Text style={styles.shareOptionText}>More Sharing Options</Text>
              </TouchableOpacity>

              {/* SHARE FEEDBACK */}

              {shareNotice !== "" && (
                <Text
                  style={styles.shareNoticeText}
                  accessibilityLiveRegion="polite"
                >
                  {shareNotice}
                </Text>
              )}

              {/* OPEN SELECTED PLATFORM */}

              {shareTarget && (
                <TouchableOpacity
                  style={styles.shareOpenButton}
                  accessibilityRole="button"
                  onPress={() => void openShareTarget()}
                >
                  <Text style={styles.shareOpenButtonText}>
                    Open{" "}
                    {shareTarget === "facebook"
                      ? "Facebook"
                      : shareTarget === "instagram"
                        ? "Instagram"
                        : "TikTok"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}
