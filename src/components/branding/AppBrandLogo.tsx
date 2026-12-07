import Svg, { G, Path } from "react-native-svg";
// ==========================================
// BRAND LOGO PROPS
// ==========================================

type AppBrandLogoProps = {
  width?: number;
};

// ==========================================
// KITAB O SUNNAT BRAND LOGO
// ==========================================

export default function AppBrandLogo({ width = 126 }: AppBrandLogoProps) {
  const height = (width * 145) / 240;

  return (
    <Svg width={width} height={height} viewBox="0 0 240 145">
      {/* GOLDEN ISLAMIC ARCH */}

      <G
        fill="none"
        stroke="#D4AF37"
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Path
          d="
            M66 89
            V66
            Q66 39 94 28
            Q110 21 120 9
            Q130 21 146 28
            Q174 39 174 66
            V89
          "
        />

        {/* CENTRAL MOSQUE DOME */}

        <Path
          d="
            M108 76
            V59
            Q108 48 120 41
            Q132 48 132 59
            V76
            Z
          "
          fill="#D4AF37"
        />

        <Path d="M120 39 V32" />
      </G>

      {/* CRESCENT */}

      <Path
        d="
          M122 1
          A9 9 0 1 0 131 12
          A7 7 0 0 1 122 1
          Z
        "
        fill="#E1D2A2"
      />

      {/* GOLDEN BOOK OUTLINE */}

      <Path
        d="
          M120 100
          Q88 70 40 77
          L17 119
          Q77 105 120 136
          Q163 105 223 119
          L200 77
          Q152 70 120 100
          Z
        "
        fill="#D4AF37"
      />

      {/* GREEN BOOK COVER */}

      <Path
        d="
          M120 98
          Q88 70 43 75
          L26 111
          Q79 102 120 128
          Q161 102 214 111
          L197 75
          Q152 70 120 98
          Z
        "
        fill="#064E3B"
      />

      {/* OPEN QURAN PAGES */}

      <Path
        d="
          M120 94
          Q87 66 48 71
          L34 103
          Q82 97 120 121
          Q158 97 206 103
          L192 71
          Q153 66 120 94
          Z
        "
        fill="#F7F7F0"
      />

      {/* PAGE DETAILS */}

      <G fill="none" stroke="#235F4B" strokeWidth={2.5} strokeLinecap="round">
        <Path d="M120 94 V120" />

        <Path d="M53 82 Q87 81 110 100" />

        <Path d="M48 91 Q84 90 110 110" />

        <Path d="M187 82 Q153 81 130 100" />

        <Path d="M192 91 Q156 90 130 110" />
      </G>
    </Svg>
  );
}
