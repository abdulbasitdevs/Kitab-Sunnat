import { Text, View } from "react-native";

import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Pattern,
  Rect,
  Stop,
} from "react-native-svg";

import AppBrandLogo from "./AppBrandLogo";

import { styles } from "./AppIntroBanner.styles";
// ==========================================
// DECORATIVE ISLAMIC LANTERN
// ==========================================

function Lantern({ x }: { x: number }) {
  return (
    <G
      transform={`translate(${x} 20)`}
      stroke="#D4AF37"
      strokeWidth={1.2}
      strokeLinejoin="round"
    >
      <Path d="M0 0 V27" fill="none" />

      <Path d="M0 25 L-9 36 H9 Z" fill="#D4AF37" />

      <Path d="M-9 37 L-7 58 H7 L9 37 Z" fill="#E1D2A2" />

      <Path d="M-3 39 V56 M3 39 V56" stroke="#A68132" />

      <Path d="M-7 59 L0 65 L7 59 Z" fill="#D4AF37" />

      <Circle cx={0} cy={47} r={3} fill="#FFF4CC" stroke="none" />
    </G>
  );
}

// ==========================================
// ISLAMIC DECORATIVE BACKGROUND
// ==========================================

function BannerBackground() {
  return (
    <View style={styles.decorativeBackground} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 190"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="bannerGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#043C2F" />

            <Stop offset="100%" stopColor="#075941" />
          </LinearGradient>

          <Pattern
            id="islamicPattern"
            width={28}
            height={28}
            patternUnits="userSpaceOnUse"
          >
            <Path
              d="
                M14 0 L28 14 L14 28 L0 14 Z
                M7 7 H21 V21 H7 Z
              "
              stroke="#E1D2A2"
              strokeWidth={0.6}
              opacity={0.12}
              fill="none"
            />
          </Pattern>
        </Defs>

        {/* GREEN BACKGROUND */}

        <Rect width={400} height={190} fill="url(#bannerGradient)" />

        {/* ISLAMIC GEOMETRIC PATTERN */}

        <Rect width={400} height={190} fill="url(#islamicPattern)" />

        {/* OUTER GOLDEN ARCH */}

        <Path
          d="
            M7 190
            V101
            Q7 53 53 48
            Q58 22 107 20
            Q140 20 154 0

            M393 190
            V101
            Q393 53 347 48
            Q342 22 293 20
            Q260 20 246 0
          "
          fill="none"
          stroke="#D4AF37"
          strokeWidth={1.8}
          opacity={0.9}
        />

        {/* DECORATIVE LANTERNS */}

        <Lantern x={43} />

        <Lantern x={357} />

        {/* LEFT MOSQUE SILHOUETTE */}

        <Path
          d="
            M0 190 V166
            H10 V148 H15 V166
            H22 V143
            Q34 119 46 143
            V166
            H54 V151
            H59 V166
            H73 V190 Z
          "
          fill="#033D30"
          opacity={0.8}
        />

        {/* RIGHT MOSQUE SILHOUETTE */}

        <Path
          d="
            M400 190 V166
            H390 V148 H385 V166
            H378 V143
            Q366 119 354 143
            V166
            H346 V151
            H341 V166
            H327 V190 Z
          "
          fill="#033D30"
          opacity={0.8}
        />

        {/* BOTTOM GOLDEN BORDER */}

        <Path d="M0 189 H400" stroke="#D4AF37" strokeWidth={1} opacity={0.7} />
      </Svg>
    </View>
  );
}

// ==========================================
// KITAB O SUNNAT INTRO BANNER
// ==========================================

type AppIntroBannerProps = {
  compact?: boolean;
};

export default function AppIntroBanner({
  compact = false,
}: AppIntroBannerProps) {
  return (
    <View style={styles.container}>
      <BannerBackground />

      <View style={[styles.content, compact && styles.compactContent]}>
        {/* ISLAMIC BRAND LOGO */}

        <AppBrandLogo width={compact ? 100 : 112} />

        {/* ENGLISH APP TITLE */}

        <Text style={styles.englishTitle}>Kitab o Sunnat</Text>
        {/* URDU APP TITLE */}

        {!compact && (
          <View style={styles.urduTitleRow}>
            <View style={styles.titleDecoration} />

            <Text style={styles.urduTitle}>کتاب و سنت</Text>

            <View style={styles.titleDecoration} />
          </View>
        )}

        {/* APP INTRO TAGLINE */}

        <View
          style={[
            styles.taglineContainer,
            compact && styles.compactTaglineContainer,
          ]}
        >
          <Text style={styles.tagline}>
            Quran, Sunnah aur Hidayat aik hi jagah
          </Text>
        </View>
      </View>
    </View>
  );
}
