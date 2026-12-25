import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useAuth } from "../lib/auth";
import { Container } from "./ui";

export function Screen({
  title,
  subtitle,
  children,
  onRefresh,
  refreshing,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-white"
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 24 }}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor="#0D6E6E" />
        ) : undefined
      }
    >
      <Container>
        {/* leave room for the floating language toggle */}
        <Text className="text-2xl font-bold text-primary pr-24">{title}</Text>
        {subtitle ? <Text className="text-gray-500 mt-1">{subtitle}</Text> : null}
        <View className="mt-3">{children}</View>
      </Container>
    </ScrollView>
  );
}

export function ComingSoon({ step }: { step: string }) {
  const { t } = useTranslation();
  return (
    <View className="rounded-2xl bg-card p-5 mt-4">
      <Text className="text-gray-600">{t("comingSoon", { step })}</Text>
    </View>
  );
}

export function LogoutButton() {
  const { logout, user } = useAuth();
  const { t } = useTranslation();
  const role = user ? t(`roles.${user.role}`) : "";
  return (
    <View className="mt-10 rounded-2xl bg-card p-4">
      <Text className="text-gray-500 mb-2">
        {t("common.signedInAs", { name: user?.name ?? "", role })}
      </Text>
      <Pressable onPress={logout} className="bg-primary rounded-xl py-3 items-center">
        <Text className="text-white font-semibold">{t("common.logout")}</Text>
      </Pressable>
    </View>
  );
}
