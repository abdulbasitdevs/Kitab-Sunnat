const NAMED_ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": String.fromCharCode(34),
  "&#39;": String.fromCharCode(39),
  "&apos;": String.fromCharCode(39),
  "&hellip;": "…",
  "&ndash;": "–",
  "&mdash;": "—",
  "&laquo;": "«",
  "&raquo;": "»",
  "&lsquo;": "‘",
  "&rsquo;": "’",
  "&ldquo;": "“",
  "&rdquo;": "”",
};

function decodeHtmlEntities(value: string): string {
  let text = value.replace(/&#x([0-9a-f]+);?/gi, (match, hex: string) => {
    const codePoint = Number.parseInt(hex, 16);

    return Number.isFinite(codePoint) && codePoint <= 0x10ffff
      ? String.fromCodePoint(codePoint)
      : match;
  });

  text = text.replace(/&#(\d+);?/g, (match, decimal: string) => {
    const codePoint = Number.parseInt(decimal, 10);

    return Number.isFinite(codePoint) && codePoint <= 0x10ffff
      ? String.fromCodePoint(codePoint)
      : match;
  });

  return text.replace(
    /&(nbsp|amp|lt|gt|quot|#39|apos|hellip|ndash|mdash|laquo|raquo|lsquo|rsquo|ldquo|rdquo);/gi,
    (match) => NAMED_ENTITIES[match.toLowerCase()] ?? match,
  );
}

/**
 * Converts stored Tafseer HTML into clean plain text for React Native.
 *
 * The original Tafseer dataset is never modified.
 * Formatting is applied only at display time.
 */
export function formatTafseerText(value: string): string {
  if (!value) {
    return "";
  }

  // Plain text needs no processing.
  if (!value.includes("<") && !value.includes("&")) {
    return value;
  }

  let text = value.replace(/<!--[\s\S]*?-->/g, "");

  // Line breaks.
  text = text.replace(/<br\s*\/?>/gi, "\n");

  // Lists.
  text = text.replace(/<li\b[^>]*>/gi, "• ");
  text = text.replace(/<\/li\s*>/gi, "\n");

  // Paragraph/block spacing.
  text = text.replace(/<\/(?:p|div|section|article|h[1-6])\s*>/gi, "\n\n");

  text = text.replace(/<(?:p|div|section|article|h[1-6])\b[^>]*>/gi, "");

  // Links: preserve only the visible text.
  text = text.replace(/<a\b[^>]*>/gi, "");
  text = text.replace(/<\/a\s*>/gi, "");

  // Remove script/style content completely.
  text = text.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
  text = text.replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "");

  // Remove any remaining HTML tags but keep their text.
  text = text.replace(/<[^>]*>/g, "");

  // Decode HTML entities.
  text = decodeHtmlEntities(text);

  // Clean whitespace without damaging Urdu text.
  text = text.replace(/\u00a0/g, " ");
  text = text.replace(/[ \t]+\n/g, "\n");
  text = text.replace(/\n[ \t]+/g, "\n");
  text = text.replace(/\n{3,}/g, "\n\n");

  return text.trim();
}
