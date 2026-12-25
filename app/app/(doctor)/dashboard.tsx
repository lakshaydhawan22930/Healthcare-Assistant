import { Text, View } from "react-native";
import { Link } from "expo-router";
import { useTranslation } from "react-i18next";
import { LogoutButton, Screen } from "../../src/components/Screen";
import { Card, Chip, Empty, KeyValue, SectionTitle } from "../../src/components/ui";
import { useDoctorAppointments, useDoctorProfile } from "../../src/lib/queries";

function fmtDateTime(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function DoctorDashboard() {
  const { t } = useTranslation();
  const { data: doc, isLoading, error, refetch, isRefetching } = useDoctorProfile();
  const { data: appts } = useDoctorAppointments();

  const now = Date.now();
  const list = appts ?? [];
  const upcoming = list.filter((a: any) => new Date(a.slotStart).getTime() >= now && a.status !== "cancelled");

  return (
    <Screen
      title={t("doctorHome.title")}
      subtitle={t("doctorHome.subtitle")}
      onRefresh={refetch}
      refreshing={isRefetching}
    >
      <SectionTitle
        action={
          <Link href="/(doctor)/edit-profile" className="text-primary font-semibold text-sm">
            {t("common.edit")}
          </Link>
        }
      >
        {t("doctorProfile.title")}
      </SectionTitle>

      {isLoading ? (
        <Card><Empty text={t("common.loading")} /></Card>
      ) : error || !doc ? (
        <Card><Text className="text-danger">{t("vault.loadError")}</Text></Card>
      ) : (
        <Card>
          <KeyValue k={t("doctorProfile.doctorId")} v={doc.code || "—"} />
          <KeyValue k={t("doctorProfile.name")} v={doc.user?.name ?? "—"} />
          <KeyValue k={t("doctorProfile.specialty")} v={doc.specialty} />
          <KeyValue k={t("doctorProfile.hospital")} v={doc.hospital} />
          <KeyValue k={t("doctorProfile.city")} v={`${doc.area}, ${doc.city}, ${doc.state || "—"}`} />
          <KeyValue k={t("doctorProfile.fee")} v={`₹${doc.consultationFee}`} />
          <Text className="text-gray-400 text-xs mt-3">
            {t("doctorProfile.registeredOn")}: {fmtDateTime(doc.createdAt)}
          </Text>
          <Text className="text-gray-400 text-xs">
            {t("doctorProfile.lastUpdated")}: {fmtDateTime(doc.updatedAt)}
          </Text>
        </Card>
      )}

      <SectionTitle>{t("appts.upcoming")}</SectionTitle>
      {upcoming.length === 0 ? (
        <Card><Empty text={t("appts.none")} /></Card>
      ) : (
        upcoming.map((a: any) => (
          <Card key={a.id} className="mb-2">
            <View className="flex-row justify-between">
              <Text className="text-gray-900 font-bold">{a.patient?.user?.name ?? "—"}</Text>
              <Chip
                label={
                  a.summary?.status === "ready"
                    ? t("summary.title")
                    : a.summary?.status === "failed"
                      ? "!"
                      : "…"
                }
                tone={a.summary?.status === "ready" ? "primary" : "neutral"}
              />
            </View>
            <Text className="text-gray-500 mt-1">{fmtDateTime(a.slotStart)}</Text>
            {a.symptomText ? <Text className="text-gray-500 text-xs mt-1">“{a.symptomText}”</Text> : null}
            <Link
              href={{ pathname: "/(doctor)/appointment/[id]", params: { id: a.id } }}
              className="text-primary font-semibold text-sm mt-2"
            >
              {t("summary.title")} →
            </Link>
          </Card>
        ))
      )}

      <LogoutButton />
    </Screen>
  );
}
