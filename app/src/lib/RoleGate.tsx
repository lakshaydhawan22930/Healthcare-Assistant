import { Redirect } from "expo-router";
import { ActivityIndicator, Platform, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import type { Role } from "@meditrack/shared";
import { useAuth } from "./auth";

interface Props {
  role: Role;
  /** If true, this area is not available on web (patients are mobile-only). */
  mobileOnly?: boolean;
  /** If true, this area is not available on native (admin is web-only initially). */
  webOnly?: boolean;
  children: React.ReactNode;
}

export function RoleGate({ role, mobileOnly, webOnly, children }: Props) {
  const { user, loading, logout } = useAuth();
  const { t } = useTranslation();
  const isWeb = Platform.OS === "web";

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#0D6E6E" />
      </View>
    );
  }

  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role !== role) return <Redirect href="/" />;

  // Patients are mobile-only in production. During local dev, let the web build
  // through so the patient flow is testable without a device/simulator.
  const blockOnWeb = mobileOnly && isWeb && !__DEV__;
  if (blockOnWeb) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-8">
        <View className="w-full max-w-[420px] items-center">
          <Text className="text-2xl font-bold text-primary mb-2 text-center">
            {t("getApp.title")}
          </Text>
          <Text className="text-center text-gray-500">{t("getApp.body")}</Text>
          <Pressable
            onPress={logout}
            className="mt-6 bg-primary rounded-xl py-3 px-8 items-center"
          >
            <Text className="text-white font-semibold">{t("getApp.backToLogin")}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (webOnly && !isWeb) return <Redirect href="/" />;

  return <>{children}</>;
}
