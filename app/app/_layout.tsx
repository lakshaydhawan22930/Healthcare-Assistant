import "../src/global.css";
import "../src/i18n";
import { useEffect } from "react";
import { View } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import i18n from "../src/i18n";
import { getStoredLang } from "../src/lib/prefs";
import { AuthProvider } from "../src/lib/auth";
import { LanguageToggle } from "../src/components/LanguageToggle";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

export default function RootLayout() {
  useEffect(() => {
    getStoredLang().then((l) => {
      if (l && l !== i18n.language) i18n.changeLanguage(l);
    });
  }, []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="dark" />
          <View style={{ flex: 1 }}>
            <Stack screenOptions={{ headerShown: false }} />
            <LanguageToggle />
          </View>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
