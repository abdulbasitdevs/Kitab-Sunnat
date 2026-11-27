import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";
import { BrandColors } from "../../constants/theme";
import { getQuranMetadata } from "../../database/repositories/quranRepository";
import { styles } from "./SourcesScreen.styles";

export default function SourcesScreen() {
  const router = useRouter();

  const [metadata, setMetadata] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    async function loadSources() {
      setLoading(true);
      setError("");

      try {
        const data = await getQuranMetadata();

        if (!data.copyright_notice) {
          throw new Error("Quran copyright notice is missing.");
        }

        if (isActive) {
          setMetadata(data);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load source information.",
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    void loadSources();

    return () => {
      isActive = false;
    };
  }, [retryCount]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const handleSourceLink = async () => {
    try {
      await Linking.openURL("https://tanzil.net/");
    } catch (err) {
      console.warn("Unable to open source website:", err);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <AppHeader title="Sources & Credits" onBack={handleBack} />
        </View>

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={BrandColors.primary} />
          </View>
        ) : error ? (
          <View style={styles.centerState}>
            <Text style={styles.errorText}>{error}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => setRetryCount((previous) => previous + 1)}
              accessibilityRole="button"
            >
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.heading}>Sources & Credits</Text>

            <Text style={styles.description}>
              Information about the Islamic content, original sources and
              licenses used in Kitab o Sunnat.
            </Text>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Holy Quran</Text>

              <Text style={styles.label}>Content Provider</Text>

              <Text style={styles.value}>{metadata.source}</Text>

              <Text style={styles.label}>Text Format</Text>

              <Text style={styles.value}>{metadata.text_type}</Text>

              <Text style={styles.label}>Source Version</Text>

              <Text style={styles.value}>{metadata.source_version}</Text>

              <Text style={styles.label}>License</Text>

              <Text style={styles.value}>{metadata.license}</Text>

              <Text style={styles.label}>Copyright & Terms of Use</Text>

              <Text style={styles.copyright} selectable>
                {metadata.copyright_notice}
              </Text>

              <TouchableOpacity
                onPress={handleSourceLink}
                accessibilityRole="link"
              >
                <Text style={styles.link}>Visit Tanzil Project</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
