import { AmiriQuran_400Regular } from "@expo-google-fonts/amiri-quran";
import { NotoNastaliqUrdu_400Regular } from "@expo-google-fonts/noto-nastaliq-urdu";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { initializeDatabase } from "../database/initialize";
import { QuranSessionProvider } from "../features/quran/QuranSessionContext";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    AmiriQuran_400Regular,
    NotoNastaliqUrdu_400Regular,
  });

  const [databaseReady, setDatabaseReady] = useState(false);
  const [databaseError, setDatabaseError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Permanent application database initialization.

  useEffect(() => {
    let active = true;

    initializeDatabase()
      .then(() => {
        if (active) {
          setDatabaseReady(true);
          setDatabaseError(false);
        }
      })
      .catch((error) => {
        console.error("Database initialization failed:", error);

        if (active) {
          setDatabaseError(true);
        }
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  // Database error screen.

  if (databaseError) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F7F7F0",
          padding: 24,
        }}
      >
        <StatusBar style="dark" />

        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: "#183B30",
            textAlign: "center",
          }}
        >
          Unable to initialize database
        </Text>

        <Text
          style={{
            color: "#718078",
            marginTop: 10,
            textAlign: "center",
          }}
        >
          Please try again.
        </Text>

        <Pressable
          onPress={() => {
            setDatabaseError(false);
            setRetryCount((count) => count + 1);
          }}
          style={{
            backgroundColor: "#064E3B",
            paddingVertical: 12,
            paddingHorizontal: 28,
            borderRadius: 10,
            marginTop: 20,
          }}
        >
          <Text
            style={{
              color: "#FFFFFF",
              fontWeight: "600",
            }}
          >
            Try Again
          </Text>
        </Pressable>
      </View>
    );
  }

  // Application loading screen.

  if ((!fontsLoaded && !fontError) || !databaseReady) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F7F7F0",
        }}
      >
        <StatusBar style="dark" />

        <ActivityIndicator size="large" color="#064E3B" />
      </View>
    );
  }

  // Application navigation and Quran session provider.

  return (
    <QuranSessionProvider>
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "#F7F7F0",
          },
          animation: "slide_from_right",
        }}
      />
    </QuranSessionProvider>
  );
}
