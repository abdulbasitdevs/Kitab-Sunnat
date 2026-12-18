import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "../components/AppHeader";
import HadithKitabsScreen from "../features/hadith/HadithKitabsScreen";
import { styles } from "../features/hadith/HadithScreen.styles";

export default function HadithKitabsPage() {
  const params = useLocalSearchParams<{
    editionId?: string;
    collectionName?: string;
  }>();

  const editionId =
    typeof params.editionId === "string" ? params.editionId : "";

  const collectionName =
    typeof params.collectionName === "string"
      ? params.collectionName
      : "Hadith";

  if (!editionId.trim()) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <AppHeader title="Kitabain" />
          </View>

          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>
              Please select a Hadith collection.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <HadithKitabsScreen
      key={editionId}
      editionId={editionId}
      collectionName={collectionName}
    />
  );
}
