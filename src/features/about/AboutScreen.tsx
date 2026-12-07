import Ionicons from "@expo/vector-icons/Ionicons";

import Constants from "expo-constants";

import { ScrollView, Text, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import AppHeader from "../../components/AppHeader";

import AppIntroBanner from "../../components/branding/AppIntroBanner";

import { BrandColors as COLORS } from "../../constants/theme";

import {
  ABOUT_DUA,
  APP_INFORMATION,
  APP_VALUES,
  DEVELOPER_INFORMATION,
} from "./aboutContent";

import { styles } from "./AboutScreen.styles";

// ==========================================
// ABOUT APP SCREEN
// ==========================================

export default function AboutScreen() {
  const appVersion = Constants.expoConfig?.version ?? "Unknown";

  // ========================================
  // APPLICATION DETAILS
  // ========================================

  const applicationDetails = [
    {
      label: "App Name",
      value: APP_INFORMATION.name,
    },
    {
      label: "Version",
      value: appVersion,
    },
    {
      label: "Developer",
      value: DEVELOPER_INFORMATION.name,
    },
    {
      label: "Architecture",
      value: APP_INFORMATION.architecture,
    },
    {
      label: "Category",
      value: APP_INFORMATION.category,
    },
  ];

  // ========================================
  // SCREEN UI
  // ========================================

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.container}>
        {/* SCREEN HEADER */}

        <View style={styles.header}>
          <AppHeader title="About App" arabicTitle="تعارف" />
        </View>

        {/* SCROLLABLE ABOUT CONTENT */}

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* EXISTING ISLAMIC BRAND BANNER */}

          <AppIntroBanner />

          <View style={styles.versionContainer}>
            <Text style={styles.versionText}>VERSION {appVersion}</Text>
          </View>

          <View style={styles.content}>
            {/* ================================== */}
            {/* ABOUT APPLICATION */}
            {/* ================================== */}

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardIcon}>
                  <Ionicons
                    name="book-outline"
                    size={23}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.cardTitle}>About Kitab o Sunnat</Text>
              </View>

              <Text style={styles.cardDescription}>
                {APP_INFORMATION.description}
              </Text>
            </View>

            {/* ================================== */}
            {/* DEVELOPER PROFILE */}
            {/* ================================== */}

            <View style={styles.developerCard}>
              <View style={styles.developerHeader}>
                <View style={styles.developerAvatar}>
                  <Text style={styles.developerInitials}>
                    {DEVELOPER_INFORMATION.initials}
                  </Text>
                </View>

                <Text style={styles.developerCredit}>
                  {DEVELOPER_INFORMATION.credit}
                </Text>

                <Text style={styles.developerName}>
                  {DEVELOPER_INFORMATION.name}
                </Text>

                <Text style={styles.developerUrduName}>
                  {DEVELOPER_INFORMATION.urduName}
                </Text>

                <View style={styles.developerRoleBadge}>
                  <Text style={styles.developerRole}>
                    {DEVELOPER_INFORMATION.role}
                  </Text>
                </View>
              </View>

              <View style={styles.developerBody}>
                <Text style={styles.developerDescription}>
                  {DEVELOPER_INFORMATION.description}
                </Text>

                <View style={styles.goldDivider} />

                <View style={styles.dedicationRow}>
                  <Ionicons
                    name="heart-outline"
                    size={19}
                    color={COLORS.secondary}
                  />

                  <Text style={styles.dedicationText}>
                    {DEVELOPER_INFORMATION.dedication}
                  </Text>
                </View>
              </View>
            </View>

            {/* ================================== */}
            {/* OUR MISSION */}
            {/* ================================== */}

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardIcon}>
                  <Ionicons
                    name="flag-outline"
                    size={23}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.cardTitle}>Our Mission</Text>
              </View>

              <Text style={styles.cardDescription}>
                {APP_INFORMATION.mission}
              </Text>
            </View>

            {/* ================================== */}
            {/* APPLICATION VALUES */}
            {/* ================================== */}

            <View style={styles.valuesGrid}>
              {APP_VALUES.map((item) => (
                <View key={item.id} style={styles.valueCard}>
                  <View style={styles.valueIcon}>
                    <Ionicons
                      name={item.icon}
                      size={27}
                      color={COLORS.primary}
                    />
                  </View>

                  <Text style={styles.valueTitle}>{item.title}</Text>

                  <Text style={styles.valueDescription}>
                    {item.description}
                  </Text>
                </View>
              ))}
            </View>

            {/* ================================== */}
            {/* APPLICATION INFORMATION */}
            {/* ================================== */}

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardIcon}>
                  <Ionicons
                    name="information-circle-outline"
                    size={23}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.cardTitle}>Application Information</Text>
              </View>

              {applicationDetails.map((item, index) => (
                <View key={item.label}>
                  {index > 0 && <View style={styles.infoDivider} />}

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>{item.label}</Text>

                    <Text style={styles.infoValue}>{item.value}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* ================================== */}
            {/* DUA AND ACKNOWLEDGEMENT */}
            {/* ================================== */}

            <View style={styles.duaCard}>
              <Ionicons name="heart" size={27} color={COLORS.gold} />

              <Text style={styles.duaArabic}>{ABOUT_DUA.arabic}</Text>

              <Text style={styles.duaTitle}>{ABOUT_DUA.title}</Text>

              <Text style={styles.duaDescription}>{ABOUT_DUA.description}</Text>
            </View>

            {/* ================================== */}
            {/* SCREEN FOOTER */}
            {/* ================================== */}

            <View style={styles.footer}>
              <Text style={styles.footerCredit}>
                Developed by {DEVELOPER_INFORMATION.name}
              </Text>

              <Text style={styles.footerName}>{APP_INFORMATION.name}</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
