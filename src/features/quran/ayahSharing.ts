import * as Clipboard from "expo-clipboard";

import { Linking, Platform, Share } from "react-native";

// ==========================================
// SHARING TYPES
// ==========================================

export type AyahSharingContent = {
  arabicText: string;
  urduTranslation: string;
  translatorName: string;
  surahName: string;
  surahId: number;
  ayahNumber: number;
};

// ==========================================
// FORMAT AYAH FOR COPY AND SHARE
// ==========================================

export function formatAyahForSharing(content: AyahSharingContent): string {
  if (!content.arabicText.trim() || !content.urduTranslation.trim()) {
    throw new Error("Ayah or Urdu translation is unavailable.");
  }

  return [
    content.arabicText,

    "",

    content.urduTranslation,

    "",

    `Surah ${content.surahName} (${content.surahId}:${content.ayahNumber})`,

    `Translation: ${content.translatorName}`,

    "",

    "Kitab o Sunnat — کتاب و سنت",
  ].join("\n");
}

// ==========================================
// COPY AYAH AND TRANSLATION
// ==========================================

export async function copyAyah(content: AyahSharingContent): Promise<void> {
  const message = formatAyahForSharing(content);

  const success = await Clipboard.setStringAsync(message);

  if (!success) {
    throw new Error("Unable to copy Ayah.");
  }
}

// ==========================================
// SHARE ON WHATSAPP
// ==========================================

export async function shareAyahOnWhatsApp(
  content: AyahSharingContent,
): Promise<void> {
  const message = formatAyahForSharing(content);

  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;

  await Linking.openURL(url);
}

// ==========================================
// NATIVE AND WEB SHARING
// ==========================================

export async function shareAyah(
  content: AyahSharingContent,
): Promise<"shared" | "copied" | "cancelled"> {
  const message = formatAyahForSharing(content);

  // Browser sharing support.

  if (Platform.OS === "web") {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          text: message,
        });

        return "shared";
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return "cancelled";
        }
      }
    }

    // Desktop browsers may not support
    // the Web Share API. Copy instead.

    await copyAyah(content);

    return "copied";
  }

  // Android and iOS native share menu.

  const result = await Share.share({
    message,
  });

  if (result.action === Share.dismissedAction) {
    return "cancelled";
  }

  return "shared";
}

// ==========================================
// FACEBOOK SHARING
// ==========================================

// Facebook does not reliably support
// prefilled plain-text posts.
//
// Copy the original content first.
// The user can then paste it into a post.

export async function prepareAyahForFacebook(
  content: AyahSharingContent,
): Promise<void> {
  await copyAyah(content);
}

export async function openFacebook(): Promise<void> {
  await Linking.openURL("https://www.facebook.com/");
}
