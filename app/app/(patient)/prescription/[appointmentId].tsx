import { ScrollView, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { Card, Container, Empty, SectionTitle } from "../../../src/components/ui";
import { usePrescription } from "../../../src/lib/queries";

export default function PatientPrescription() {
  const { t } = useTranslation();
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const { data, isLoading, error } = usePrescription(String(appointmentId));

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 20 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary pr-24">{t("rx.viewTitle")}</Text>

        {isLoading ? (
          <Card className="mt-4"><Empty text="…" /></Card>
        ) : error || !data ? (
          <Card className="mt-4"><Empty text={t("rx.noPrescription")} /></Card>
        ) : (
          <>
            <Text className="text-gray-500 mt-1">
              {data.doctor?.user?.name} · {data.doctor?.specialty}
            </Text>

            <SectionTitle>{t("rx.diagnosis")}</SectionTitle>
            <Card>
              <Text className="text-gray-800">{data.diagnosisNotes || t("summary.none")}</Text>
            </Card>

            <SectionTitle>{t("vault.meds")}</SectionTitle>
            <Card>
              {((data.items as any[]) ?? []).map((it, i) => (
                <Text key={i} className="text-gray-800 py-0.5">
                  • {it.drug} — {it.dose}, {it.frequency}
                  {it.durationDays ? ` (${it.durationDays}d)` : ""}
                </Text>
              ))}
            </Card>
          </>
        )}
      </Container>
    </ScrollView>
  );
}
