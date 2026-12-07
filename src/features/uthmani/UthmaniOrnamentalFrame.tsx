import { memo } from "react";
import { StyleSheet, View } from "react-native";

import Svg, { Circle, Defs, G, Path, Pattern, Rect } from "react-native-svg";

// ==========================================
// ORNAMENTAL FRAME COLORS
// ==========================================

const COLORS = {
  green: "#073E30",
  darkGreen: "#032C23",
  gold: "#C9A65A",
  lightGold: "#E8D19A",
  leaf: "#75916B",
  flower: "#DCC28A",
  cream: "#FFF9EA",
} as const;

// ==========================================
// REUSABLE FLORAL PATTERN
// ==========================================

function FloralMotif() {
  return (
    <G>
      {/* Curved golden branches */}

      <Path
        d="M 0 24 C 18 2, 30 2, 48 24
           S 78 46, 96 24"
        fill="none"
        stroke={COLORS.gold}
        strokeWidth={1.2}
      />

      <Path
        d="M 0 24 C 18 46, 30 46, 48 24
           S 78 2, 96 24"
        fill="none"
        stroke={COLORS.lightGold}
        strokeWidth={0.8}
      />

      {/* Symmetrical green leaves */}

      <Path
        d="M 12 16 Q 5 2, 24 6 Q 25 14, 12 16 Z
           M 36 16 Q 43 2, 24 6 Q 23 14, 36 16 Z
           M 60 32 Q 53 46, 72 42 Q 73 34, 60 32 Z
           M 84 32 Q 91 46, 72 42 Q 71 34, 84 32 Z"
        fill={COLORS.leaf}
        stroke={COLORS.gold}
        strokeWidth={0.7}
      />

      {/* Golden floral centerpiece */}

      <G transform="translate(48 24)">
        {[0, 60, 120, 180, 240, 300].map((rotation) => (
          <Path
            key={rotation}
            d="M 0 0
                 C -9 -5, -6 -15, 0 -12
                 C 6 -15, 9 -5, 0 0 Z"
            rotation={rotation}
            fill={COLORS.flower}
            stroke={COLORS.lightGold}
            strokeWidth={0.5}
          />
        ))}

        <Circle
          r={4}
          fill={COLORS.green}
          stroke={COLORS.lightGold}
          strokeWidth={1}
        />

        <Circle r={1.5} fill={COLORS.gold} />
      </G>

      <Circle cx={24} cy={24} r={2} fill={COLORS.lightGold} />

      <Circle cx={72} cy={24} r={2} fill={COLORS.lightGold} />
    </G>
  );
}

// ==========================================
// DECORATIVE CORNER
// ==========================================

function CornerMotif() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 64 64">
      <Path
        d="M 2 62 V 2 H 62
           Q 54 18, 38 22
           Q 22 38, 22 50
           Q 10 54, 2 62 Z"
        fill={COLORS.green}
        stroke={COLORS.gold}
        strokeWidth={2}
      />

      <Path
        d="M 8 48
           Q 10 10, 48 8
           Q 34 24, 21 21
           Q 24 34, 8 48 Z"
        fill={COLORS.leaf}
        stroke={COLORS.lightGold}
        strokeWidth={1}
      />

      <Path
        d="M 8 8
           Q 22 10, 26 26
           Q 10 22, 8 8 Z"
        fill={COLORS.gold}
      />

      <Circle cx={12} cy={12} r={4} fill={COLORS.lightGold} />

      <Path
        d="M 6 36 Q 22 22, 36 6"
        fill="none"
        stroke={COLORS.lightGold}
        strokeWidth={1.3}
      />
    </Svg>
  );
}

// ==========================================
// FRAME BORDER STRIP
// ==========================================

type BorderStripProps = {
  vertical?: boolean;
  patternId: string;
};

function BorderStrip({ vertical = false, patternId }: BorderStripProps) {
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <Pattern
          id={patternId}
          width={vertical ? 24 : 48}
          height={vertical ? 48 : 24}
          patternUnits="userSpaceOnUse"
        >
          <G
            transform={
              vertical ? "translate(24 0) rotate(90) scale(0.5)" : "scale(0.5)"
            }
          >
            <FloralMotif />
          </G>
        </Pattern>
      </Defs>

      <Rect width="100%" height="100%" fill={COLORS.darkGreen} />

      <Rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </Svg>
  );
}

// ==========================================
// REUSABLE MUSHAF ORNAMENTAL FRAME
// ==========================================

type OrnamentalFrameProps = {
  pageNumber: number;
};

function UthmaniOrnamentalFrame({ pageNumber }: OrnamentalFrameProps) {
  const patternPrefix = `mushaf-frame-${pageNumber}`;

  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.overlay}
    >
      {/* Horizontal floral borders */}

      <View style={[styles.horizontal, styles.top]}>
        <BorderStrip patternId={`${patternPrefix}-top`} />
      </View>

      <View style={[styles.horizontal, styles.bottom]}>
        <BorderStrip patternId={`${patternPrefix}-bottom`} />
      </View>

      {/* Vertical floral borders */}

      <View style={[styles.vertical, styles.left]}>
        <BorderStrip vertical patternId={`${patternPrefix}-left`} />
      </View>

      <View style={[styles.vertical, styles.right]}>
        <BorderStrip vertical patternId={`${patternPrefix}-right`} />
      </View>

      {/* Decorative corners */}

      <View style={[styles.corner, styles.topLeft]}>
        <CornerMotif />
      </View>

      <View style={[styles.corner, styles.topRight]}>
        <CornerMotif />
      </View>

      <View style={[styles.corner, styles.bottomLeft]}>
        <CornerMotif />
      </View>

      <View style={[styles.corner, styles.bottomRight]}>
        <CornerMotif />
      </View>

      {/* Fine golden outlines */}

      <View style={styles.outerOutline} />

      <View style={styles.innerOutline} />
    </View>
  );
}

export default memo(UthmaniOrnamentalFrame);

// ==========================================
// FRAME STYLES
// ==========================================

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
  },
  horizontal: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 24,
  },

  vertical: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 24,
  },

  top: {
    top: 0,
  },

  bottom: {
    bottom: 0,
  },

  left: {
    left: 0,
  },

  right: {
    right: 0,
  },

  corner: {
    position: "absolute",
    width: 42,
    height: 42,
  },

  topLeft: {
    top: 0,
    left: 0,
  },

  topRight: {
    top: 0,
    right: 0,
    transform: [{ rotate: "90deg" }],
  },

  bottomLeft: {
    bottom: 0,
    left: 0,
    transform: [{ rotate: "-90deg" }],
  },

  bottomRight: {
    bottom: 0,
    right: 0,
    transform: [{ rotate: "180deg" }],
  },

  outerOutline: {
    ...StyleSheet.absoluteFill,
    borderWidth: 2,
    borderColor: COLORS.gold,
  },

  innerOutline: {
    position: "absolute",
    top: 24,
    bottom: 24,
    left: 24,
    right: 24,
    borderWidth: 1.5,
    borderColor: COLORS.gold,
  },
});
