import { memo, useState } from "react";
import { Text, View } from "react-native";

import type { QuranSurah } from "../../database/repositories/quranRepository";

import type { UthmaniLayoutPage } from "./uthmaniPageLayout";

import { toArabicNumber } from "./uthmaniTextPreparation";

import UthmaniOrnamentalFrame from "./UthmaniOrnamentalFrame";
import { styles } from "./UthmaniPage.styles";

// ==========================================
// PAGE PROPS
// ==========================================

type UthmaniPageProps = {
  page: UthmaniLayoutPage;
  surahs: readonly QuranSurah[];
  pageWidth?: number;
  zoom?: number;
  fontSize: number;
  lineHeight: number;
};

// ==========================================
// CLASSIC MUSHAF PAGE
// ==========================================

function UthmaniPage({
  page,
  surahs,
  pageWidth,
  zoom = 1,
  fontSize,
  lineHeight,
}: UthmaniPageProps) {
  const [pageHeight, setPageHeight] = useState(0);

  const scaledWidth = pageWidth ? pageWidth * zoom : undefined;

  const scaledHeight = pageHeight ? pageHeight * zoom : undefined;
  return (
    <View
      style={{
        width: scaledWidth ?? "100%",
        height: scaledHeight,
      }}
    >
      <View
        onLayout={(event) => {
          const height = event.nativeEvent.layout.height;

          setPageHeight((previous) =>
            previous === height ? previous : height,
          );
        }}
        style={[
          styles.pageContainer,
          {
            width: pageWidth ?? "100%",
            transform: [{ scale: zoom }],
            transformOrigin: "top left",
          },
        ]}
      >
        <View style={styles.outerFrame}>
          <View style={styles.decorativeFrame}>
            <UthmaniOrnamentalFrame pageNumber={page.number} />

            <View
              style={[
                styles.innerFrame,
                page.isOpeningPage && styles.openingPage,
              ]}
            >
              {/* Quran page content */}

              {page.blocks.map((block, index) => {
                const key = `${page.number}-${index}`;

                if (block.type === "surah-heading") {
                  const surah = surahs.find(
                    (item) => item.id === block.surahId,
                  );

                  return (
                    <View key={key} style={styles.surahHeadingOuter}>
                      <View style={styles.surahHeading}>
                        <Text style={styles.headingOrnament}>❖</Text>

                        <Text
                          style={[
                            styles.surahHeadingText,
                            {
                              fontSize: fontSize - 1,
                              lineHeight,
                            },
                          ]}
                          allowFontScaling={false}
                        >
                          {surah?.name_arabic}
                        </Text>

                        <Text style={styles.headingOrnament}>❖</Text>
                      </View>
                    </View>
                  );
                }

                if (block.type === "bismillah") {
                  return (
                    <Text
                      key={key}
                      style={[
                        styles.bismillah,
                        {
                          fontSize,
                          lineHeight,
                        },
                      ]}
                      allowFontScaling={false}
                    >
                      {block.text}
                    </Text>
                  );
                }

                return (
                  <Text
                    key={key}
                    style={[
                      styles.quranLine,
                      page.isOpeningPage && styles.openingPageLine,
                      {
                        fontSize,
                        lineHeight,
                      },
                    ]}
                    allowFontScaling={false}
                  >
                    {block.line.text}
                  </Text>
                );
              })}

              {/* Decorative page number */}

              <View style={styles.footer}>
                <View style={styles.footerDivider} />

                <View style={styles.pageNumberBox}>
                  <Text style={styles.pageNumber}>
                    {toArabicNumber(page.number)}
                  </Text>
                </View>

                <View style={styles.footerDivider} />
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

export default memo(UthmaniPage);
