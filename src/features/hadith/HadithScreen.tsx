import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";
import AppIntroBanner from "../../components/branding/AppIntroBanner";

import { BrandColors as COLORS } from "../../constants/theme";

import {
  getHadithCollections,
  type HadithCollection,
} from "../../database/repositories/hadithRepository";

import { styles } from "./HadithScreen.styles";

// ==========================================
// HADITH COLLECTION CATALOG
// ==========================================

const HADITH_BOOKS = [
  {
    id: "sahih_bukhari",
    nameUrdu: "صحیح بخاری",
    nameEnglish: "Sahih Bukhari",
  },
  {
    id: "sahih_muslim",
    nameUrdu: "صحیح مسلم",
    nameEnglish: "Sahih Muslim",
  },
  {
    id: "sunan_abu_dawood",
    nameUrdu: "سنن ابی داؤد",
    nameEnglish: "Sunan Abu Dawood",
  },
  {
    id: "jami_tirmidhi",
    nameUrdu: "جامع ترمذی",
    nameEnglish: "Jami Tirmidhi",
  },
  {
    id: "sunan_nasai",
    nameUrdu: "سنن نسائی",
    nameEnglish: "Sunan Nasai",
  },
  {
    id: "sunan_ibn_majah",
    nameUrdu: "سنن ابن ماجہ",
    nameEnglish: "Sunan Ibn Majah",
  },
  {
    id: "muwatta_malik_yahya",
    nameUrdu: "موطا امام مالک (روایت یحییٰ)",
    nameEnglish: "Muwatta Imam Malik (Yahya)",
  },
] as const;

// ==========================================
// COLLECTION CARD TYPE
// ==========================================

type CollectionCardItem = {
  id: string;
  nameUrdu: string;
  nameEnglish: string;
  collection: HadithCollection | undefined;
};

// ==========================================
// HADITH COLLECTIONS SCREEN
// ==========================================

export default function HadithScreen() {
  const router = useRouter();

  const [collections, setCollections] = useState<HadithCollection[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // ========================================
  // LOAD DATABASE COLLECTIONS
  // ========================================

  useEffect(() => {
    let active = true;

    getHadithCollections()
      .then((items) => {
        if (!active) return;

        setCollections(items);
        setError("");
        setLoading(false);
      })
      .catch((cause) => {
        if (!active) return;

        console.error("Hadith collections loading failed:", cause);

        setError("Unable to load Hadith collections.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retry]);

  // ========================================
  // MERGE CATALOG WITH DATABASE
  // ========================================

  const collectionCards: CollectionCardItem[] = HADITH_BOOKS.map((book) => ({
    ...book,

    collection: collections.find((collection) => collection.id === book.id),
  }));

  // ========================================
  // RETRY LOADING
  // ========================================

  const retryLoading = () => {
    setError("");
    setLoading(true);
    setRetry((previous) => previous + 1);
  };

  // ========================================
  // OPEN SELECTED COLLECTION
  // ========================================

  const openCollection = (collection: HadithCollection) => {
    router.push({
      pathname: "/hadith-kitabs",
      params: {
        editionId: collection.editionId,
        collectionName: collection.nameUrdu,
      },
    });
  };

  // ========================================
  // COLLECTION CARD
  // ========================================

  const renderCollection = (item: CollectionCardItem) => {
    const collection = item.collection;

    const available = collection !== undefined;

    return (
      <TouchableOpacity
        style={[
          styles.collectionCard,

          !available && styles.collectionCardUnavailable,
        ]}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={item.nameEnglish}
        accessibilityState={{
          disabled: !available,
        }}
        disabled={!available}
        onPress={() => {
          if (collection) {
            openCollection(collection);
          }
        }}
      >
        {/* BOOK ICON */}

        <View style={styles.collectionIcon}>
          <MaterialCommunityIcons
            name="book-open-variant"
            size={32}
            color={available ? COLORS.primary : COLORS.muted}
          />
        </View>

        {/* BOOK NAME */}

        <View style={styles.collectionInfo}>
          <Text style={styles.collectionUrdu}>{item.nameUrdu}</Text>

          <Text style={styles.collectionEnglish}>{item.nameEnglish}</Text>
        </View>

        {/* AVAILABILITY STATUS */}

        <Text
          style={[
            styles.collectionStatus,

            available
              ? styles.collectionAvailableText
              : styles.collectionUnavailableText,
          ]}
        >
          {available ? "Available" : "Coming Soon"}
        </Text>
      </TouchableOpacity>
    );
  };

  // ========================================
  // SCREEN CONTENT
  // ========================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <AppIntroBanner compact />

        <View style={styles.header}>
          <AppHeader title="Hadith" arabicTitle="حدیث نبوی" />
        </View>

        <View style={styles.content}>
          {loading ? (
            <View style={styles.statusContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />

              <Text style={styles.statusText}>
                Loading Hadith collections...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.statusContainer}>
              <Text style={styles.statusText}>{error}</Text>

              <TouchableOpacity
                style={styles.retryButton}
                onPress={retryLoading}
                accessibilityRole="button"
              >
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.listHeader}>
                <Text style={styles.sectionTitle}>Hadith Collections</Text>

                <Text style={styles.countText}>
                  {collectionCards.length} Collections
                </Text>
              </View>

              <FlatList
                style={styles.list}
                data={collectionCards}
                numColumns={2}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => renderCollection(item)}
                columnWrapperStyle={styles.collectionRow}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
              />
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
