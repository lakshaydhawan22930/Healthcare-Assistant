import { Tabs } from "expo-router";
import { Text } from "react-native";
import { useTranslation } from "react-i18next";
import { RoleGate } from "../../src/lib/RoleGate";

const icon =
  (glyph: string) =>
  ({ color }: { color: string }) =>
    <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function PatientLayout() {
  const { t } = useTranslation();
  return (
    <RoleGate role="patient" mobileOnly>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: "#0D6E6E",
        }}
      >
        <Tabs.Screen name="dashboard" options={{ title: t("tabs.vault"), tabBarIcon: icon("🗂️") }} />
        <Tabs.Screen name="history" options={{ title: t("tabs.history"), tabBarIcon: icon("📜") }} />
        <Tabs.Screen name="notifications" options={{ title: t("tabs.alerts"), tabBarIcon: icon("🔔") }} />
        <Tabs.Screen name="find-doctor" options={{ href: null }} />
        <Tabs.Screen name="book/[doctorId]" options={{ href: null }} />
        <Tabs.Screen name="prescription/[appointmentId]" options={{ href: null }} />
        <Tabs.Screen name="edit-profile" options={{ href: null }} />
        <Tabs.Screen name="add-medication" options={{ href: null }} />
        <Tabs.Screen name="add-record" options={{ href: null }} />
      </Tabs>
    </RoleGate>
  );
}
