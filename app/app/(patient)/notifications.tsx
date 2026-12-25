import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Screen } from "../../src/components/Screen";
import { Card, Empty } from "../../src/components/ui";
import { useMarkNotificationRead, useNotifications } from "../../src/lib/queries";

function ago(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PatientNotifications() {
  const { t } = useTranslation();
  const { data, isLoading, refetch, isRefetching } = useNotifications();
  const markRead = useMarkNotificationRead();
  const list = data ?? [];

  return (
    <Screen
      title={t("alerts.title")}
      subtitle={t("alerts.subtitle")}
      onRefresh={refetch}
      refreshing={isRefetching}
    >
      {isLoading ? (
        <Empty text="…" />
      ) : list.length === 0 ? (
        <Card>
          <Empty text={t("alerts.none")} />
        </Card>
      ) : (
        list.map((n: any) => (
          <Card key={n.id} className={`mb-2 ${n.readAt ? "opacity-60" : ""}`}>
            <View className="flex-row justify-between">
              <Text className="text-gray-900 font-bold flex-1">{n.title}</Text>
              {!n.readAt && <View className="w-2 h-2 rounded-full bg-primary mt-1.5 ml-2" />}
            </View>
            <Text className="text-gray-600 mt-0.5">{n.body}</Text>
            <Text className="text-gray-400 text-xs mt-1">{ago(n.createdAt)}</Text>
            {!n.readAt && (
              <Pressable onPress={() => markRead.mutate(n.id)}>
                <Text className="text-primary text-xs font-semibold mt-2">{t("alerts.markRead")}</Text>
              </Pressable>
            )}
          </Card>
        ))
      )}
    </Screen>
  );
}
