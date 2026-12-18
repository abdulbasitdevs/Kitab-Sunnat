import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "../../components/AppHeader";
import BottomNavigation from "../../components/BottomNavigation";
import AppIntroBanner from "../../components/branding/AppIntroBanner";
import EmptyState from "../../components/EmptyState";
import SearchBar from "../../components/SearchBar";
import { BrandColors } from "../../constants/theme";
import parahData from "../../data/quran/parahs.json";
import arabicNames from "../../data/quran/surah-arabic-names.json";
import surahData from "../../data/quran/surahs.json";
import { styles } from "./QuranScreen.styles";
import type { QuranBookmarkMode } from "./surahBookmarksStorage";
import { useParahBookmarks } from "./useParahBookmarks";
import { useSurahBookmarks } from "./useSurahBookmarks";
const COLORS = {
  ...BrandColors,
  gold: BrandColors.lightGold,
};
type Tab = "Surah" | "Parah" | "Bookmarks";

type QuranScreenProps = {
  mode?: QuranBookmarkMode;
};

export default function QuranScreen({
  mode = "translation",
}: QuranScreenProps) {
  const router = useRouter();

  const readerPath = mode === "uthmani" ? "/uthmani-reader" : "/quran-reader";

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("Surah");
  const [selected, setSelected] = useState("");

  const { ids, ready, error, toggle } = useSurahBookmarks(mode);
  const savedSurahs = surahData.filter((surah) => ids.includes(surah.id));
  const {
    ids: parahBookmarkIds,
    ready: parahBookmarksReady,
    error: parahBookmarksError,
    toggle: toggleParahBookmark,
  } = useParahBookmarks(mode);

  const savedParahs = Array.from(
    { length: 30 },
    (_, index) => index + 1,
  ).filter((id) => parahBookmarkIds.includes(id));
  const tabs: Tab[] = ["Surah", "Parah", "Bookmarks"];

  const normalize = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/[^a-z0-9\u0621-\u064A]/g, "")
      .replace(/([a-z])\1+/g, "$1");

  const query = search.trim().toLowerCase();

  const surahQuery = query
    .replace(/^(surah|sura|surat|surat-e|surah-e)\s*[-:]?\s*/i, "")
    .replace(/^س[ُ]?ور[َ]?[ةہه][ُ]?\s*/, "")
    .trim();

  const normalizedQuery = normalize(surahQuery);

  const filteredSurahs = surahData.filter((surah) => {
    if (!normalizedQuery) return true;

    const arabicName =
      arabicNames.data.find((item) => item.number === surah.id)?.name ||
      surah.name;

    const searchableNames = [
      surah.transliteration,
      surah.name,
      surah.translation,
      arabicName,
    ];

    if (/^\d+$/.test(normalizedQuery)) {
      return String(surah.id) === normalizedQuery;
    }

    return searchableNames.some((name) =>
      normalize(name).includes(normalizedQuery),
    );
  });

  const parahs = Array.from({ length: 30 }, (_, index) => index + 1).filter(
    (number) => String(number).includes(query),
  );

  const renderSurah = (item: (typeof surahData)[number]) => (
    <View style={styles.surahCard}>
      <TouchableOpacity
        style={styles.surahRowContent}
        activeOpacity={0.75}
        onPress={() =>
          router.push({
            pathname: readerPath,
            params: {
              surahId: String(item.id),
            },
          })
        }
      >
        <View style={styles.numberBox}>
          <Text style={styles.numberText}>{item.id}</Text>
        </View>

        <View style={styles.surahInfo}>
          <Text style={styles.surahName}>{item.transliteration}</Text>

          <Text style={styles.surahMeaning}>{item.translation}</Text>

          <Text style={styles.surahMeta}>
            {item.type === "meccan" ? "Makki" : "Madani"}
            {" · "}
            {item.total_verses} Ayahs
          </Text>
        </View>

        <Text style={styles.surahArabic}>
          {arabicNames.data
            .find((surah) => surah.number === item.id)
            ?.name.replace(/^سُورَةُ\s+/, "") || item.name}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.bookmarkButton}
        disabled={!ready}
        onPress={() => toggle(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`${ids.includes(item.id) ? "Remove bookmark for" : "Bookmark"} ${item.transliteration}`}
        accessibilityState={{
          selected: ids.includes(item.id),
          disabled: !ready,
        }}
      >
        <MaterialCommunityIcons
          name={ids.includes(item.id) ? "bookmark" : "bookmark-outline"}
          size={24}
          color={ids.includes(item.id) ? COLORS.primary : COLORS.muted}
        />
      </TouchableOpacity>
    </View>
  );
  const renderParah = (item: number) => {
    const isSaved = parahBookmarkIds.includes(item);

    return (
      <View style={styles.surahCard}>
        <TouchableOpacity
          style={styles.surahRowContent}
          activeOpacity={0.75}
          onPress={() =>
            router.push({
              pathname: readerPath,
              params: {
                juzId: String(item),
              },
            })
          }
        >
          <View style={styles.numberBox}>
            <Text style={styles.numberText}>{item}</Text>
          </View>

          <View style={styles.surahInfo}>
            <Text style={styles.surahName}>Parah {item}</Text>

            <Text style={styles.surahMeta}>Juz {item}</Text>
          </View>

          <Text style={styles.surahArabic}>
            {parahData.find((parah) => parah.id === item)?.name}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bookmarkButton}
          disabled={!parahBookmarksReady}
          onPress={() => toggleParahBookmark(item)}
          accessibilityRole="button"
          accessibilityLabel={
            isSaved
              ? `Remove bookmark for Parah ${item}`
              : `Bookmark Parah ${item}`
          }
          accessibilityState={{
            selected: isSaved,
            disabled: !parahBookmarksReady,
          }}
        >
          <MaterialCommunityIcons
            name={isSaved ? "bookmark" : "bookmark-outline"}
            size={24}
            color={isSaved ? COLORS.primary : COLORS.muted}
          />
        </TouchableOpacity>
      </View>
    );
  };
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* KITAB O SUNNAT INTRO BANNER */}

        <AppIntroBanner compact />

        {/* COMPACT HEADER */}

        <View style={styles.header}>
          <AppHeader
            title="Al Quran"
            arabicTitle="القرآن الكريم"
            onBack={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/quran-reading-mode");
              }
            }}
          />

          {/* SEARCH BAR */}
          {activeTab !== "Bookmarks" && (
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder={
                activeTab === "Parah"
                  ? "Search Parah number"
                  : "Search Surah..."
              }
            />
          )}
        </View>

        <View style={styles.content}>
          {/* TABS */}
          <View style={styles.tabs}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.activeTab]}
                onPress={() => {
                  setActiveTab(tab);
                  setSearch("");
                  setSelected("");
                }}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === tab && styles.activeTabText,
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {error ? <Text style={styles.emptyText}>{error}</Text> : null}

          {parahBookmarksError ? (
            <Text style={styles.emptyText}>{parahBookmarksError}</Text>
          ) : null}

          {/* TEMPORARY NOTICE */}
          {selected !== "" && (
            <TouchableOpacity
              style={styles.notice}
              onPress={() => setSelected("")}
            >
              <Text style={styles.noticeText}>{selected}</Text>

              <Text style={styles.noticeText}>✕</Text>
            </TouchableOpacity>
          )}

          {/* SURAH LIST */}
          {activeTab === "Surah" && (
            <FlatList
              style={styles.scrollableList}
              data={filteredSurahs}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                <View style={styles.listHeader}>
                  <Text style={styles.sectionTitle}>All Surahs</Text>

                  <Text style={styles.countText}>
                    {filteredSurahs.length} Surahs
                  </Text>
                </View>
              }
              ListEmptyComponent={
                <Text style={styles.emptyText}>No Surah found.</Text>
              }
              extraData={ids}
              renderItem={({ item }) => renderSurah(item)}
            />
          )}

          {/* PARAH LIST */}

          {activeTab === "Parah" && (
            <FlatList
              style={styles.scrollableList}
              data={parahs}
              keyExtractor={(item) => String(item)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              extraData={parahBookmarkIds}
              ListHeaderComponent={
                <View style={styles.listHeader}>
                  <Text style={styles.sectionTitle}>All Parahs</Text>

                  <Text style={styles.countText}>{parahs.length} Parahs</Text>
                </View>
              }
              ListEmptyComponent={
                <Text style={styles.emptyText}>No Parah found.</Text>
              }
              renderItem={({ item }) => renderParah(item)}
            />
          )}

          {/* BOOKMARKS */}

          {activeTab === "Bookmarks" &&
            (!ready || !parahBookmarksReady ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                  {error || parahBookmarksError || "Loading bookmarks..."}
                </Text>
              </View>
            ) : savedSurahs.length === 0 && savedParahs.length === 0 ? (
              <EmptyState
                icon="bookmark-outline"
                title="No Bookmarks Yet"
                description="Your saved Surahs and Parahs will appear here."
              />
            ) : (
              <FlatList
                style={styles.scrollableList}
                data={[
                  ...savedSurahs.map((surah) => ({
                    type: "surah" as const,
                    id: surah.id,
                    surah,
                  })),
                  ...savedParahs.map((id) => ({
                    type: "parah" as const,
                    id,
                  })),
                ]}
                extraData={[ids, parahBookmarkIds]}
                keyExtractor={(item) => `${item.type}:${item.id}`}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                  <View style={styles.listHeader}>
                    <Text style={styles.sectionTitle}>Saved Bookmarks</Text>

                    <Text style={styles.countText}>
                      {savedSurahs.length + savedParahs.length} Bookmarks
                    </Text>
                  </View>
                }
                renderItem={({ item }) =>
                  item.type === "surah"
                    ? renderSurah(item.surah)
                    : renderParah(item.id)
                }
              />
            ))}
        </View>

        {/* FIXED BOTTOM NAVIGATION */}
        <BottomNavigation
          items={[
            {
              id: "Home",
              label: "Home",
              icon: "home-outline",
            },
            {
              id: "Surah",
              label: "Quran",
              icon: "book-open-variant",
            },
            {
              id: "Parah",
              label: "Parah",
              icon: "bookshelf",
            },
            {
              id: "Bookmarks",
              label: "Saved",
              icon: "bookmark-outline",
            },
          ]}
          activeItem={activeTab}
          onSelect={(id) => {
            if (id === "Home") {
              router.replace("/");
              return;
            }

            if (id === "Surah" || id === "Parah" || id === "Bookmarks") {
              setActiveTab(id);
              setSearch("");
              setSelected("");
            }
          }}
        />
      </View>
    </SafeAreaView>
  );
}
