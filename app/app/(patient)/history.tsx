import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Screen } from "../../src/components/Screen";
import { Card, Chip, Empty } from "../../src/components/ui";
import { useMyAppointments } from "../../src/lib/queries";

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PatientHistory() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data, isLoading, refetch, isRefetching } = useMyAppointments();

  const now = Date.now();
  const list = data ?? [];
  const upcoming = list.filter((a: any) => new Date(a.slotStart).getTime() >= now && a.status !== "cancelled");
  const past = list.filter((a: any) => new Date(a.slotStart).getTime() < now || a.status === "cancelled");

  const statusLabel = (s: string) =>
    s === "completed" ? t("appts.statusCompleted") : s === "cancelled" ? t("appts.statusCancelled") : t("appts.statusBooked");

  const Row = ({ a }: { a: any }) => (
    <Card className="mb-2">
      <View className="flex-row justify-between">
        <Text className="text-gray-900 font-bold">{a.doctor?.user?.name ?? "—"}</Text>
        <Chip label={statusLabel(a.status)} tone={a.status === "cancelled" ? "danger" : "primary"} />
      </View>
      <Text className="text-primary text-xs font-semibold mt-0.5">{a.doctor?.specialty}</Text>
      <Text className="text-gray-500 mt-1">{fmt(a.slotStart)}</Text>
      {a.symptomText ? <Text className="text-gray-500 text-xs mt-1">“{a.symptomText}”</Text> : null}
      {a.prescription ? (
        <Pressable
          onPress={() =>
            router.push({ pathname: "/(patient)/prescription/[appointmentId]", params: { appointmentId: a.id } })
          }
        >
          <Text className="text-primary text-xs font-semibold mt-2">{t("appts.hasPrescription")} →</Text>
        </Pressable>
      ) : null}
    </Card>
  );

  return (
    <Screen
      title={t("appts.title")}
      subtitle={t("appts.subtitle")}
      onRefresh={refetch}
      refreshing={isRefetching}
    >
      {isLoading ? (
        <Empty text="…" />
      ) : list.length === 0 ? (
        <Card>
          <Empty text={t("appts.none")} />
        </Card>
      ) : (
        <>
          {upcoming.length > 0 && (
            <>
              <Text className="text-base font-bold text-gray-800 mt-2 mb-2">{t("appts.upcoming")}</Text>
              {upcoming.map((a: any) => (
                <Row key={a.id} a={a} />
              ))}
            </>
          )}
          {past.length > 0 && (
            <>
              <Text className="text-base font-bold text-gray-800 mt-4 mb-2">{t("appts.past")}</Text>
              {past.map((a: any) => (
                <Row key={a.id} a={a} />
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
