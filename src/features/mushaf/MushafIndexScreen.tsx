import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { FlatList, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppIntroBanner from "../../components/branding/AppIntroBanner";

import AppHeader from "../../components/AppHeader";
import BottomNavigation from "../../components/BottomNavigation";
import EmptyState from "../../components/EmptyState";
import SearchBar from "../../components/SearchBar";

import { BrandColors as COLORS } from "../../constants/theme";

import parahData from "../../data/quran/parahs.json";
import arabicNames from "../../data/quran/surah-arabic-names.json";
import surahData from "../../data/quran/surahs.json";

import { styles } from "../quran/QuranScreen.styles";

import { getMushafStartPage } from "./mushafPageMapping";
import { getMushafSource, type MushafFormatId } from "./mushafSources";

type Tab = "Surah" | "Parah" | "Bookmarks";

type IndexItem = {
  id: number;
  mode: "surah" | "parah";
  name: string;
  arabicName: string;
  meaning?: string;
  description: string;
};

type Props = {
  format: MushafFormatId;
};

const tabs: Tab[] = ["Surah", "Parah", "Bookmarks"];

const surahs: IndexItem[] = surahData.map((surah) => ({
  id: surah.id,
  mode: "surah",
  name: surah.transliteration,

  arabicName:
    arabicNames.data
      .find((item) => item.number === surah.id)
      ?.name.replace(/^سُورَةُ\s+/, "") || surah.name,

  meaning: surah.translation,

  description:
    `${surah.type === "meccan" ? "Makki" : "Madani"}` +
    ` · ${surah.total_verses} Ayahs`,
}));

const parahs: IndexItem[] = parahData.map((parah) => ({
  id: parah.id,
  mode: "parah",
  name: `Parah ${parah.id}`,
  arabicName: parah.name,
  description: `Juz ${parah.id}`,
}));

const allItems = [...surahs, ...parahs];

function getItemKey(item: IndexItem) {
  return `${item.mode}:${item.id}`;
}

const validBookmarkKeys = new Set(allItems.map(getItemKey));

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[^a-z0-9\u0621-\u064A]/g, "")
    .replace(/([a-z])\1+/g, "$1");
}

export default function MushafIndexScreen({ format }: Props) {
  const router = useRouter();
  const source = getMushafSource(format);

  const storageKey = `kitab-sunnat:mushaf:${format}:bookmarks:v1`;

  const [activeTab, setActiveTab] = useState<Tab>("Surah");

  const [search, setSearch] = useState("");

  const [bookmarks, setBookmarks] = useState<string[]>([]);

  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  const [storageError, setStorageError] = useState("");

  const [notice, setNotice] = useState("");

  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadBookmarks() {
      try {
        const raw = await AsyncStorage.getItem(storageKey);

        const parsed: unknown = raw ? JSON.parse(raw) : [];

        if (!Array.isArray(parsed)) {
          throw new Error("Invalid bookmark data.");
        }

        const saved = [
          ...new Set(
            parsed.filter(
              (value): value is string =>
                typeof value === "string" && validBookmarkKeys.has(value),
            ),
          ),
        ];

        if (active) {
          setBookmarks(saved);
          setReady(true);
        }
      } catch {
        if (active) {
          setStorageError("Unable to load bookmarks.");
        }
      }
    }

    void loadBookmarks();
  }, [storageKey]);

  async function toggleBookmark(item: IndexItem) {
    if (!ready || savingRef.current) {
      return;
    }

    const key = getItemKey(item);

    const next = bookmarks.includes(key)
      ? bookmarks.filter((value) => value !== key)
      : [...bookmarks, key];

    savingRef.current = true;
    setSaving(true);
    setStorageError("");

    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));

      setBookmarks(next);
    } catch {
      setStorageError("Unable to save bookmark.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function changeTab(tab: Tab) {
    setActiveTab(tab);
    setSearch("");
    setNotice("");
  }

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/quran-reading-mode");
    }
  }

  function openItem(item: IndexItem) {
    const page = getMushafStartPage(format, item.mode, item.id);

    if (page === null) {
      setNotice(`${item.name}: page mapping is not yet available.`);
      return;
    }

    setNotice("");

    router.push({
      pathname: "/mushaf-reader",
      params: {
        format,
        page: String(page),
        mode: item.mode,
        number: String(item.id),
        name: item.arabicName,
      },
    });
  }

  const searchValue = search
    .trim()
    .replace(/^(surah|sura|surat|parah|para|juz)\s*[-:]?\s*/i, "");

  const query = normalize(searchValue);

  const items =
    activeTab === "Surah"
      ? surahs
      : activeTab === "Parah"
        ? parahs
        : allItems.filter((item) => bookmarks.includes(getItemKey(item)));

  const filteredItems = items.filter((item) => {
    if (!query) {
      return true;
    }

    if (/^\d+$/.test(query)) {
      return String(item.id) === query;
    }

    return (
      normalize(item.name).includes(query) ||
      normalize(item.arabicName).includes(query) ||
      normalize(item.meaning ?? "").includes(query)
    );
  });

  function renderItem(item: IndexItem) {
    const saved = bookmarks.includes(getItemKey(item));

    return (
      <View style={styles.surahCard}>
        <TouchableOpacity
          style={styles.surahRowContent}
          activeOpacity={0.75}
          onPress={() => openItem(item)}
          accessibilityRole="button"
          accessibilityLabel={item.name}
        >
          <View style={styles.numberBox}>
            <Text style={styles.numberText}>{item.id}</Text>
          </View>

          <View style={styles.surahInfo}>
            <Text style={styles.surahName}>{item.name}</Text>

            {item.meaning && (
              <Text style={styles.surahMeaning}>{item.meaning}</Text>
            )}

            <Text style={styles.surahMeta}>{item.description}</Text>
          </View>

          <Text style={styles.surahArabic}>{item.arabicName}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bookmarkButton}
          disabled={!ready || saving}
          onPress={() => toggleBookmark(item)}
          accessibilityRole="button"
          accessibilityLabel={
            saved ? `Remove bookmark for ${item.name}` : `Bookmark ${item.name}`
          }
          accessibilityState={{
            selected: saved,
            disabled: !ready || saving,
          }}
        >
          <MaterialCommunityIcons
            name={saved ? "bookmark" : "bookmark-outline"}
            size={24}
            color={saved ? COLORS.primary : COLORS.muted}
          />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* KITAB O SUNNAT INTRO BANNER */}

        <AppIntroBanner compact />

        {/* Header and search */}

        <View style={styles.header}>
          <AppHeader
            title={`${source.linesPerPage}-Line Quran`}
            arabicTitle="القرآن الكريم"
            onBack={goBack}
          />

          {activeTab !== "Bookmarks" && (
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder={
                activeTab === "Parah" ? "Search Parah..." : "Search Surah..."
              }
            />
          )}
        </View>

        <View style={styles.content}>
          {/* Surah, Parah and Bookmarks tabs */}

          <View style={styles.tabs}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.activeTab]}
                onPress={() => changeTab(tab)}
                accessibilityRole="tab"
                accessibilityState={{
                  selected: activeTab === tab,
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

          {storageError !== "" && (
            <Text style={styles.emptyText}>{storageError}</Text>
          )}

          {notice !== "" && (
            <TouchableOpacity
              style={styles.notice}
              onPress={() => setNotice("")}
            >
              <Text style={styles.noticeText}>{notice}</Text>

              <Text style={styles.noticeText}>✕</Text>
            </TouchableOpacity>
          )}

          {/* Quran index and saved bookmarks */}

          {activeTab === "Bookmarks" && !ready ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                {storageError || "Loading bookmarks..."}
              </Text>
            </View>
          ) : activeTab === "Bookmarks" && filteredItems.length === 0 ? (
            <EmptyState
              icon="bookmark-outline"
              title="No Bookmarks Yet"
              description="Your saved Surahs and Parahs will appear here."
            />
          ) : (
            <FlatList
              key={activeTab}
              style={styles.scrollableList}
              data={filteredItems}
              keyExtractor={getItemKey}
              extraData={bookmarks}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={12}
              maxToRenderPerBatch={8}
              windowSize={5}
              ListHeaderComponent={
                <View style={styles.listHeader}>
                  <Text style={styles.sectionTitle}>
                    {activeTab === "Surah"
                      ? "All Surahs"
                      : activeTab === "Parah"
                        ? "All Parahs"
                        : "Saved Bookmarks"}
                  </Text>

                  <Text style={styles.countText}>
                    {filteredItems.length}{" "}
                    {activeTab === "Surah"
                      ? "Surahs"
                      : activeTab === "Parah"
                        ? "Parahs"
                        : "Bookmarks"}
                  </Text>
                </View>
              }
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  {activeTab === "Surah"
                    ? "No Surah found."
                    : "No Parah found."}
                </Text>
              }
              renderItem={({ item }) => renderItem(item)}
            />
          )}
        </View>

        {/* Bottom navigation */}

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
            } else if (id === "Surah" || id === "Parah" || id === "Bookmarks") {
              changeTab(id);
            }
          }}
        />
      </View>
    </SafeAreaView>
  );
}
