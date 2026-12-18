import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

import { useState, type ComponentProps } from "react";

import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { BrandColors as COLORS } from "../../constants/theme";

import { styles } from "./IslamicToolsScreen.styles";

// ==========================================
// TYPES
// ==========================================

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

type IslamicTool = {
  id: string;
  title: string;
  urduTitle: string;
  icon: IconName;
};

type IslamicDocument = {
  id: string;
  title: string;
  urduTitle: string;
};

type IslamicToolsScreenProps = {
  onClose: () => void;
};

// ==========================================
// ISLAMIC TOOLS
// ==========================================

const tools: readonly IslamicTool[] = [
  {
    id: "qibla",
    title: "Qibla Finder",
    urduTitle: "قبلہ کی سمت",
    icon: "compass-outline",
  },
  {
    id: "islamic-documents",
    title: "Islamic Documents",
    urduTitle: "اسلامی دستاویزات",
    icon: "file-document-outline",
  },
  {
    id: "digital-tasbeeh",
    title: "Digital Tasbeeh",
    urduTitle: "ڈیجیٹل تسبیح",
    icon: "counter",
  },
  {
    id: "islamic-calendar",
    title: "Islamic Calendar",
    urduTitle: "اسلامی تقویم",
    icon: "calendar-month-outline",
  },
  {
    id: "date-converter",
    title: "Date Converter",
    urduTitle: "تاریخ کی تبدیلی",
    icon: "calendar-sync",
  },
  {
    id: "ramadan-calendar",
    title: "Ramadan Calendar",
    urduTitle: "رمضان کیلنڈر",
    icon: "moon-waning-crescent",
  },
  {
    id: "zakat-calculator",
    title: "Zakat Calculator",
    urduTitle: "زکوٰۃ کا حساب",
    icon: "calculator",
  },
  {
    id: "nafl-prayer-times",
    title: "Nafl Prayer Times",
    urduTitle: "نوافل کے اوقات",
    icon: "weather-sunset-up",
  },
  {
    id: "fitrana-calculator",
    title: "Fitrana Calculator",
    urduTitle: "فطرانے کا حساب",
    icon: "scale-balance",
  },
  {
    id: "nearby-mosques",
    title: "Nearby Mosques",
    urduTitle: "قریبی مساجد",
    icon: "mosque",
  },
  {
    id: "prayer-tracker",
    title: "Prayer Tracker",
    urduTitle: "نماز کا ریکارڈ",
    icon: "calendar-check-outline",
  },
  {
    id: "habit-tracker",
    title: "Islamic Habit Tracker",
    urduTitle: "روزانہ نیک اعمال",
    icon: "clipboard-check-outline",
  },
];

// ==========================================
// ISLAMIC DOCUMENTS CATALOG
// ==========================================

const documents: readonly IslamicDocument[] = [
  {
    id: "nikah-nama",
    title: "Nikah Nama",
    urduTitle: "نکاح نامہ",
  },
  {
    id: "sale-agreement",
    title: "Sale Agreement",
    urduTitle: "بیع نامہ",
  },
  {
    id: "rental-agreement",
    title: "Rental Agreement",
    urduTitle: "کرایہ نامہ",
  },
  {
    id: "mutual-agreement",
    title: "Mutual Agreement",
    urduTitle: "باہمی معاہدہ",
  },
  {
    id: "loan-agreement",
    title: "Loan Agreement",
    urduTitle: "قرض نامہ",
  },
  {
    id: "partnership-agreement",
    title: "Business Partnership",
    urduTitle: "شراکت نامہ",
  },
  {
    id: "will",
    title: "Will",
    urduTitle: "وصیت نامہ",
  },
  {
    id: "power-of-attorney",
    title: "Power of Attorney",
    urduTitle: "مختار نامہ",
  },
  {
    id: "affidavit",
    title: "Affidavit",
    urduTitle: "حلف نامہ",
  },
  {
    id: "gift-deed",
    title: "Gift Deed",
    urduTitle: "ہبہ نامہ",
  },
  {
    id: "death-certificate",
    title: "Death Certificate Application",
    urduTitle: "وفات کے سرٹیفکیٹ کی درخواست",
  },
  {
    id: "payment-receipt",
    title: "Payment Receipt",
    urduTitle: "رسید ادائیگی",
  },
];

// ==========================================
// ISLAMIC TOOLS SCREEN
// ==========================================

export default function IslamicToolsScreen({
  onClose,
}: IslamicToolsScreenProps) {
  const [selectedTool, setSelectedTool] = useState<IslamicTool | null>(null);

  // ========================================
  // NAVIGATION
  // ========================================

  const handleBack = () => {
    if (selectedTool) {
      setSelectedTool(null);
      return;
    }

    onClose();
  };

  const openTool = (tool: IslamicTool) => {
    setSelectedTool(tool);
  };

  // ========================================
  // TOOL CARD
  // ========================================

  const renderTool = (tool: IslamicTool, index: number) => {
    const rowIndex = Math.floor(index / 2);

    const isPrimary = (rowIndex + (index % 2)) % 2 === 0;

    return (
      <TouchableOpacity
        key={tool.id}
        style={[
          styles.toolCard,
          isPrimary ? styles.primaryCard : styles.secondaryCard,
        ]}
        accessibilityRole="button"
        accessibilityLabel={tool.title}
        activeOpacity={0.8}
        onPress={() => openTool(tool)}
      >
        <View style={styles.iconContainer}>
          <MaterialCommunityIcons
            name={tool.icon}
            size={40}
            color={COLORS.lightGold}
          />
        </View>

        <Text style={styles.toolTitle}>{tool.title}</Text>

        <Text style={styles.toolUrdu}>{tool.urduTitle}</Text>
      </TouchableOpacity>
    );
  };

  // ========================================
  // MAIN TOOLS GRID
  // ========================================

  const renderToolsGrid = () => (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {tools.map((tool, index) => {
        if (index % 2 !== 0) {
          return null;
        }

        const nextTool = tools[index + 1];

        return (
          <View key={tool.id} style={styles.toolRow}>
            {renderTool(tool, index)}

            {nextTool ? renderTool(nextTool, index + 1) : null}
          </View>
        );
      })}
    </ScrollView>
  );

  // ========================================
  // ISLAMIC DOCUMENTS
  // ========================================

  const renderDocuments = () => (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {documents.map((document) => (
        <View key={document.id} style={styles.documentCard}>
          <View style={styles.documentIcon}>
            <MaterialCommunityIcons
              name="file-pdf-box"
              size={28}
              color={COLORS.primary}
            />
          </View>

          <View style={styles.documentContent}>
            <Text style={styles.documentTitle}>{document.title}</Text>

            <Text style={styles.documentUrdu}>{document.urduTitle}</Text>

            <Text style={styles.documentStatus}>PDF coming soon</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );

  // ========================================
  // FEATURE PLACEHOLDER
  // ========================================

  const renderPendingTool = (tool: IslamicTool) => (
    <View style={styles.pendingContainer}>
      <View style={styles.pendingIcon}>
        <MaterialCommunityIcons
          name={tool.icon}
          size={46}
          color={COLORS.primary}
        />
      </View>

      <Text style={styles.pendingTitle}>Coming Soon</Text>

      <Text style={styles.pendingText}>This feature is under development.</Text>
    </View>
  );

  // ========================================
  // SCREEN CONTENT
  // ========================================

  const renderContent = () => {
    if (!selectedTool) {
      return renderToolsGrid();
    }

    if (selectedTool.id === "islamic-documents") {
      return renderDocuments();
    }

    return renderPendingTool(selectedTool);
  };

  // ========================================
  // MAIN RENDER
  // ========================================

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleBack}
    >
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.container}>
          {/* HEADER */}

          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              activeOpacity={0.7}
              onPress={handleBack}
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={26}
                color={COLORS.white}
              />
            </TouchableOpacity>

            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>
                {selectedTool?.title ?? "Islamic Tools"}
              </Text>

              <Text style={styles.headerUrdu}>
                {selectedTool?.urduTitle ?? "اسلامی سہولیات"}
              </Text>
            </View>

            <View style={styles.headerSpacer} />
          </View>

          {/* ACTIVE CONTENT */}

          {renderContent()}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
