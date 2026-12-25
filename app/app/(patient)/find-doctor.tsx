import { useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import type { TriageResult } from "@meditrack/shared";
import { Button, Card, Chip, Container, Empty } from "../../src/components/ui";
import { useDoctorSearch, useTriage } from "../../src/lib/queries";

function slotLabel(iso: string | null, noSlot: string) {
  if (!iso) return noSlot;
  return new Date(iso).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function FindDoctor() {
  const router = useRouter();
  const { t } = useTranslation();
  const triage = useTriage();
  const search = useDoctorSearch();

  const [text, setText] = useState("");
  const [result, setResult] = useState<(TriageResult & { source?: string }) | null>(null);
  const [doctors, setDoctors] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setError(null);
    if (text.trim().length < 12) {
      setError(t("findDoctor.minChars"));
      return;
    }
    try {
      const r = await triage.mutateAsync(text.trim());
      setResult(r);
      const list = await search.mutateAsync({
        specialties: r.specialties.map((s) => s.name),
      });
      setDoctors(list);
    } catch (e: any) {
      setError(e?.message ?? t("findDoctor.error"));
    }
  }

  const busy = triage.isPending || search.isPending;
  const urgencyText =
    result?.urgency === "urgent"
      ? t("findDoctor.urgencyUrgent")
      : result?.urgency === "soon"
        ? t("findDoctor.urgencySoon")
        : t("findDoctor.urgencyRoutine");
  const urgencyCls =
    result?.urgency === "urgent"
      ? "bg-red-100 border-danger"
      : result?.urgency === "soon"
        ? "bg-amber-100 border-amber-400"
        : "bg-gray-100 border-gray-300";

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 20 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary mb-1 pr-24">{t("findDoctor.title")}</Text>
        <Text className="text-gray-500 mb-4">{t("findDoctor.entrySubtitle")}</Text>

        <TextInput
          className="border border-gray-300 rounded-xl px-4 py-3 text-base bg-white"
          placeholder={t("findDoctor.placeholder")}
          placeholderTextColor="#9CA3AF"
          value={text}
          onChangeText={setText}
          multiline
          style={{ minHeight: 120, textAlignVertical: "top" }}
        />

        {error ? <Text className="text-danger mt-2">{error}</Text> : null}

        <View className="mt-3">
          <Button
            title={busy ? t("findDoctor.analysing") : t("findDoctor.findButton")}
            onPress={run}
            busy={busy}
          />
        </View>

        {result ? (
          <>
            <View className={`rounded-xl border p-3 mt-5 ${urgencyCls}`}>
              <Text className="text-gray-800 font-medium">{urgencyText}</Text>
            </View>

            <Text className="text-xs font-semibold text-gray-500 mt-4 mb-1">
              {t("findDoctor.yourWords")}
            </Text>
            <Text className="text-gray-700">{result.cleanedComplaint}</Text>

            <Text className="text-xs font-semibold text-gray-500 mt-4 mb-2">
              {t("findDoctor.suggested")}{" "}
              <Text className="text-gray-400">
                ·{" "}
                {result.source === "keyword"
                  ? t("findDoctor.keywordBadge")
                  : t("findDoctor.aiBadge")}
              </Text>
            </Text>
            <View className="flex-row flex-wrap">
              {result.specialties.map((s) => (
                <Chip key={s.name} label={s.name} tone="primary" />
              ))}
            </View>
          </>
        ) : null}

        {doctors ? (
          <>
            <Text className="text-base font-bold text-gray-800 mt-6 mb-2">
              {t("findDoctor.results")}
            </Text>
            {doctors.length === 0 ? (
              <Card>
                <Empty text={t("findDoctor.noDoctors")} />
              </Card>
            ) : (
              doctors.map((d) => (
                <Card key={d.id} className="mb-2">
                  <View className="flex-row justify-between">
                    <Text className="text-gray-900 font-bold">{d.name}</Text>
                    <Text className="text-gray-700">⭐ {d.rating.toFixed(1)}</Text>
                  </View>
                  <Text className="text-primary text-xs font-semibold mt-0.5">{d.specialty}</Text>
                  <Text className="text-gray-600 mt-0.5">
                    {d.hospital} · {d.area}, {d.city}
                  </Text>
                  <Text className="text-gray-400 text-xs mt-1">
                    {t("findDoctor.nextSlot", { when: slotLabel(d.nextSlot, t("findDoctor.noSlot")) })}
                  </Text>
                  <View className="flex-row items-center justify-between mt-3">
                    <View className="flex-row items-center flex-1">
                      <Text className="text-gray-800 font-semibold">
                        {t("findDoctor.fee", { amount: d.consultationFee })}
                      </Text>
                      {d.visitedBefore ? (
                        <View className="ml-2">
                          <Chip label={t("findDoctor.visitedBefore")} tone="neutral" />
                        </View>
                      ) : null}
                    </View>
                    <View className="shrink-0 ml-2">
                      <Button
                        title={t("findDoctor.book")}
                        onPress={() =>
                          router.push({
                            pathname: "/(patient)/book/[doctorId]",
                            params: {
                              doctorId: d.id,
                              symptom: result?.cleanedComplaint ?? text.trim(),
                              specialties: (result?.specialties ?? []).map((s) => s.name).join(","),
                            },
                          })
                        }
                      />
                    </View>
                  </View>
                </Card>
              ))
            )}
          </>
        ) : null}
      </Container>
    </ScrollView>
  );
}
