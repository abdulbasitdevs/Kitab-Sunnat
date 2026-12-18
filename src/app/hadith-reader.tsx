import { useLocalSearchParams } from "expo-router";

import { Text, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../components/AppHeader";

import HadithReaderScreen from "../features/hadith/HadithReaderScreen";

import { styles } from "../features/hadith/HadithScreen.styles";

export default function HadithReaderPage() {
  const params = useLocalSearchParams<{
    editionId?: string;
    kitabId?: string;
    language?: string;
  }>();

  const editionId =
    typeof params.editionId === "string" ? params.editionId : "";

  const kitabId = typeof params.kitabId === "string" ? params.kitabId : "";

  const language = params.language === "arabic" ? "arabic" : "urdu";

  if (!editionId.trim() || !kitabId.trim()) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <AppHeader title="Hadith" />
          </View>

          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>Please select a Hadith Kitab.</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }
  return (
    <HadithReaderScreen
      key={`${editionId}:${kitabId}:${language}`}
      editionId={editionId}
      kitabId={kitabId}
      language={language}
    />
  );
}
