import { Text, View } from "react-native";

import { styles } from "./BismillahCard.styles";

type BismillahCardProps = {
  arabicText: string;
  translation?: string | null;
  translationLanguage?: "ur" | "en";
};

export default function BismillahCard({
  arabicText,
  translation,
  translationLanguage = "ur",
}: BismillahCardProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.arabicText}>{arabicText}</Text>

      {translation ? (
        <Text
          style={[
            styles.translationText,
            translationLanguage === "ur"
              ? styles.urduTranslation
              : styles.englishTranslation,
          ]}
        >
          {translation}
        </Text>
      ) : null}
    </View>
  );
}
