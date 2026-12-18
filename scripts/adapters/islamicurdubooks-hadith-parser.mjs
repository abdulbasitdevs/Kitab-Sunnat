// --------------------------------------------------
// ISLAMIC URDU BOOKS HADITH PARSER
// --------------------------------------------------

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

// --------------------------------------------------
// SAHIH BUKHARI RECORD EXTRACTION
// --------------------------------------------------

export function parseIslamicUrduBooksBukhari(html, hadithNumber, loadHtml) {
  assert(
    typeof html === "string" && html.trim().length > 0,
    "Invalid Hadith HTML.",
  );

  assert(
    Number.isInteger(hadithNumber) && hadithNumber >= 1 && hadithNumber <= 7563,
    "Invalid Sahih Bukhari Hadith number.",
  );

  assert(typeof loadHtml === "function", "HTML parser is required.");

  const $ = loadHtml(html);

  // Identify the exact numbered Hadith.
  const numberElement = $(".hno_color").filter(
    (_, element) => $(element).text().trim() === String(hadithNumber),
  );

  assert(
    numberElement.length === 1,
    `Invalid Hadith number match: ${hadithNumber}`,
  );

  // Identify the corresponding Hadith content.
  const siblings = numberElement.parent().nextUntil("div:has(.hno_color)");

  const arabicElement = siblings.filter("div.hadith_arabic[id$=_with]");

  const translationNavigation = siblings.filter("ul.nav-tabs");

  const translationContainer = siblings.filter("div.tab-content");

  assert(
    arabicElement.length === 1 &&
      translationNavigation.length === 1 &&
      translationContainer.length === 1,
    `Invalid Hadith structure: ${hadithNumber}`,
  );

  // Select Maulana Muhammad Dawood Raz's translation.
  const translatorElement = translationNavigation
    .find("a.nav-link")
    .filter((_, element) => /دا[ؤو]د\s+راز/.test($(element).text()));

  assert(
    translatorElement.length === 1,
    `Dawood Raz translation not found: ${hadithNumber}`,
  );

  const translationTarget = translatorElement.attr("href");

  assert(
    typeof translationTarget === "string" &&
      /^#[a-zA-Z0-9_-]+$/.test(translationTarget),
    `Invalid translation target: ${hadithNumber}`,
  );

  const urduElement = translationContainer
    .find(translationTarget)
    .find("div.hadith_urdu");

  assert(urduElement.length === 1, `Invalid Urdu translation: ${hadithNumber}`);

  // Extract Arabic and Urdu chapter titles.
  const babArabicElement = $(".bab_container .fontarabic.babblue");

  const babUrduElement = $(".bab_container .fonturdu.babblue");

  assert(
    babArabicElement.length === 1 && babUrduElement.length === 1,
    `Invalid Hadith Bab: ${hadithNumber}`,
  );

  // Extract original grading without inventing attribution.
  const gradingElement = siblings
    .filter("div.takhreej_color")
    .find(".hukm_detail_color");

  assert(
    gradingElement.length === 1,
    `Invalid Hadith grading: ${hadithNumber}`,
  );

  // Verify original Hadith reference.
  const referenceElement = urduElement.find(".reference");

  assert(
    referenceElement.length === 1,
    `Invalid Hadith reference: ${hadithNumber}`,
  );

  const reference = referenceElement.text().trim();

  const referencePattern = new RegExp(`حدیث:\\s*${hadithNumber}\\s*\\]`);

  assert(
    referencePattern.test(reference),
    `Hadith reference mismatch: ${hadithNumber}`,
  );

  // Separate the reference without changing Hadith text.
  const cleanUrduElement = urduElement.clone();

  cleanUrduElement.find(".reference").remove();

  const arabicHadithWithSanad = arabicElement.text().trim();

  const urduHadithWithSanad = cleanUrduElement.text().trim();

  const babArabic = babArabicElement.text().trim();
  const babUrdu = babUrduElement.text().trim();
  const gradingOriginal = gradingElement.text().trim();

  const requiredContent = [
    arabicHadithWithSanad,
    urduHadithWithSanad,
    babArabic,
    babUrdu,
    gradingOriginal,
  ];

  assert(
    requiredContent.every((value) => value.length > 0 && !/\uFFFD/.test(value)),
    `Missing or corrupted Hadith content: ${hadithNumber}`,
  );

  return {
    hadithNumber,
    babArabic,
    babUrdu,
    arabicHadithWithSanad,
    urduHadithWithSanad,
    gradingOriginal,
    gradingScholar: null,
    reference,
  };
}
