import * as Font from "expo-font";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AppFonts } from "../../constants/theme";

// ==========================================
// NATIVE MEASUREMENT TYPES
// ==========================================

type MeasurementProps = {
  requestId: number;
  text: string;
  fontSize: number;
  onMeasured: (requestId: number, width: number) => void;
};

// ==========================================
// INVISIBLE NATIVE TEXT MEASUREMENT
// ==========================================

export function NativeTextMeasurement({
  requestId,
  text,
  fontSize,
  onMeasured,
}: MeasurementProps) {
  const [completed, setCompleted] = useState(false);

  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.container}
    >
      <Text
        style={[
          styles.text,
          {
            fontFamily: AppFonts.quran,
            fontSize,
          },
        ]}
        allowFontScaling={false}
        onTextLayout={(event) => {
          if (completed) return;

          const lines = event.nativeEvent.lines;

          if (lines.length === 0) return;

          const width =
            lines.length === 1 ? lines[0].width : Number.POSITIVE_INFINITY;

          setCompleted(true);

          onMeasured(requestId, width);
        }}
      >
        {text}
      </Text>
    </View>
  );
}

// ==========================================
// FONT AVAILABILITY
// ==========================================

export function isUthmaniNativeFontReady(): boolean {
  return Font.isLoaded(AppFonts.quran);
}

// ==========================================
// MEASUREMENT STYLES
// ==========================================

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 10000,
    opacity: 0,
  },

  text: {
    writingDirection: "rtl",
    textAlign: "right",
    includeFontPadding: false,
  },
});
