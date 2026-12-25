import { useState } from "react";
import { Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import * as DocumentPicker from "expo-document-picker";
import { Button, Card, Container, Empty, SectionTitle } from "../../../src/components/ui";
import {
  useAppointmentSummary,
  useCreatePrescription,
  useExtractPrescription,
} from "../../../src/lib/queries";

function Section({ title, items }: { title: string; items: string[] }) {
  const { t } = useTranslation();
  return (
    <>
      <SectionTitle>{title}</SectionTitle>
      <Card>
        {items.length ? (
          items.map((s, i) => (
            <Text key={i} className="text-gray-800 py-0.5">
              • {s}
            </Text>
          ))
        ) : (
          <Empty text={t("summary.none")} />
        )}
      </Card>
    </>
  );
}

type RxItem = { drug: string; dose: string; frequency: string; durationDays: string };
const emptyItem = (): RxItem => ({ drug: "", dose: "", frequency: "", durationDays: "" });

function PrescriptionForm({ appointmentId }: { appointmentId: string }) {
  const { t } = useTranslation();
  const extract = useExtractPrescription();
  const create = useCreatePrescription();

  const [diagnosis, setDiagnosis] = useState("");
  const [items, setItems] = useState<RxItem[]>([emptyItem()]);
  const [fileUrl, setFileUrl] = useState<string | undefined>();
  const [unreadable, setUnreadable] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const updateItem = (i: number, patch: Partial<RxItem>) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const addItem = () => setItems((prev) => [...prev, emptyItem()]);
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i));

  async function pickAndScan() {
    const res = await DocumentPicker.getDocumentAsync({ type: ["image/*"], copyToCacheDirectory: true });
    if (res.canceled) return;
    const asset = res.assets[0];
    const part =
      Platform.OS === "web" && (asset as any).file
        ? (asset as any).file
        : { uri: asset.uri, name: asset.name, type: asset.mimeType ?? "image/jpeg" };
    try {
      const ex = await extract.mutateAsync(part);
      setFileUrl(ex.url);
      setDiagnosis((d) => d || ex.diagnosisNotes);
      setUnreadable(ex.unreadableSections ?? []);
      if (ex.items?.length) {
        setItems(
          ex.items.map((it) => ({
            drug: it.drug,
            dose: it.dose,
            frequency: it.frequency,
            durationDays: it.durationDays != null ? String(it.durationDays) : "",
          }))
        );
      }
    } catch (e: any) {
      setError(e?.message ?? "Scan failed");
    }
  }

  async function save() {
    setError(null);
    const valid = items.filter((i) => i.drug.trim());
    if (!valid.length) {
      setError(t("rx.needAtLeastOne"));
      return;
    }
    try {
      const res = await create.mutateAsync({
        appointmentId: Number(appointmentId),
        diagnosisNotes: diagnosis,
        items: valid.map((i) => {
          const n = Number(i.durationDays);
          return {
            drug: i.drug.trim(),
            dose: i.dose.trim() || "—",
            frequency: i.frequency.trim() || "—",
            durationDays: i.durationDays.trim() && Number.isFinite(n) && n > 0 ? Math.round(n) : undefined,
          };
        }),
        fileUrl,
      });
      setResult(res);
    } catch (e: any) {
      const fieldErrors = e?.details?.fieldErrors;
      const detail = fieldErrors
        ? Object.entries(fieldErrors)
            .filter(([, msgs]) => Array.isArray(msgs) && (msgs as string[]).length)
            .map(([field, msgs]) => `${field}: ${(msgs as string[])[0]}`)
            .join("; ")
        : null;
      setError(detail || e?.message || t("rx.saveFailed"));
    }
  }

  if (result) {
    return (
      <Card>
        <Text className="text-primary font-semibold">{t("rx.saved")}</Text>
        {result.interaction ? (
          <View className="rounded-xl bg-red-100 p-3 mt-3">
            <Text className="font-bold text-gray-900">{t("rx.interactionTitle")}</Text>
            <Text className="text-gray-700 mt-1">{result.interaction.explanation?.summaryEn}</Text>
            <Text className="text-gray-500 text-xs mt-1">{result.interaction.explanation?.advice}</Text>
          </View>
        ) : null}
      </Card>
    );
  }

  return (
    <Card>
      <Pressable
        onPress={pickAndScan}
        className="border border-dashed border-primary rounded-xl py-3 items-center mb-3"
      >
        <Text className="text-primary font-semibold">
          {extract.isPending ? t("rx.scanning") : t("rx.scan")}
        </Text>
      </Pressable>
      {fileUrl ? <Text className="text-gray-400 text-xs mb-2">{t("rx.scanHint")}</Text> : null}
      {unreadable.length ? (
        <Text className="text-amber-700 text-xs mb-2">
          {t("rx.unreadable")}: {unreadable.join(", ")}
        </Text>
      ) : null}

      <Text className="text-xs font-semibold text-gray-500 mb-1">{t("rx.diagnosis")}</Text>
      <TextInput
        className="border border-gray-300 rounded-xl px-4 py-3 text-base bg-white mb-3"
        value={diagnosis}
        onChangeText={setDiagnosis}
        multiline
        style={{ minHeight: 60, textAlignVertical: "top" }}
        placeholderTextColor="#9CA3AF"
      />

      <Text className="text-xs font-semibold text-gray-500 mb-2">{t("rx.items")}</Text>
      {items.map((it, i) => (
        <View key={i} className="border border-gray-200 rounded-xl p-3 mb-2">
          <TextInput
            className="border border-gray-300 rounded-lg px-3 py-2 mb-2"
            placeholder={t("rx.drug")}
            value={it.drug}
            onChangeText={(v) => updateItem(i, { drug: v })}
            placeholderTextColor="#9CA3AF"
          />
          <View className="flex-row gap-2">
            <TextInput
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
              placeholder={t("rx.dose")}
              value={it.dose}
              onChangeText={(v) => updateItem(i, { dose: v })}
              placeholderTextColor="#9CA3AF"
            />
            <TextInput
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
              placeholder={t("rx.frequency")}
              value={it.frequency}
              onChangeText={(v) => updateItem(i, { frequency: v })}
              placeholderTextColor="#9CA3AF"
            />
          </View>
          <TextInput
            className="border border-gray-300 rounded-lg px-3 py-2 mt-2"
            placeholder={t("rx.duration")}
            value={it.durationDays}
            onChangeText={(v) => updateItem(i, { durationDays: v })}
            keyboardType="number-pad"
            placeholderTextColor="#9CA3AF"
          />
          {items.length > 1 ? (
            <Text onPress={() => removeItem(i)} className="text-danger text-xs font-semibold mt-2">
              {t("rx.remove")}
            </Text>
          ) : null}
        </View>
      ))}
      <Text onPress={addItem} className="text-primary font-semibold mb-3">
        {t("rx.addItem")}
      </Text>

      {error ? <Text className="text-danger mb-3">{error}</Text> : null}

      <Button title={create.isPending ? t("rx.saving") : t("rx.save")} onPress={save} busy={create.isPending} />
    </Card>
  );
}

export default function DoctorAppointment() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading } = useAppointmentSummary(String(id));
  const [showBrief, setShowBrief] = useState(false);

  const appt = data?.appointment;
  const s = data?.summary;
  const content = s?.contentJson as any;

  const when = appt?.slotStart
    ? new Date(appt.slotStart).toLocaleString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const sevTone = (sev: string) =>
    sev === "critical" ? "bg-red-200" : sev === "high" ? "bg-red-100" : "bg-amber-100";

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 20 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary pr-24">{t("summary.title")}</Text>
        {appt ? (
          <Text className="text-gray-500 mt-1">
            {t("summary.for", { name: appt.patientName, when })}
          </Text>
        ) : null}

        {isLoading ? (
          <Card><Empty text="…" /></Card>
        ) : !s || s.status === "pending" ? (
          <Card>
            <Text className="text-gray-600">{t("summary.generating")}</Text>
          </Card>
        ) : s.status === "failed" ? (
          <Card>
            <Text className="text-danger">{t("summary.failed")}</Text>
            {s.error ? <Text className="text-gray-400 text-xs mt-1">{s.error}</Text> : null}
          </Card>
        ) : (
          <>
            {/* Red flags */}
            <SectionTitle>{t("summary.redFlags")}</SectionTitle>
            {content?.redFlags?.length ? (
              content.redFlags.map((rf: any, i: number) => (
                <View key={i} className={`rounded-xl p-3 mb-2 ${sevTone(rf.severity)}`}>
                  <Text className="font-bold text-gray-900">
                    {rf.severity?.toUpperCase()} — {rf.item}
                  </Text>
                  <Text className="text-gray-700 mt-0.5">{rf.detail}</Text>
                </View>
              ))
            ) : (
              <Card><Empty text={t("summary.noRedFlags")} /></Card>
            )}

            {/* Snapshot */}
            <SectionTitle>{t("summary.snapshot")}</SectionTitle>
            <Card>
              <Text className="text-gray-800 py-0.5">{content?.snapshot?.name}</Text>
              <Text className="text-gray-600 py-0.5">
                Age {String(content?.snapshot?.age ?? t("summary.none"))} · {content?.snapshot?.bloodGroup}
              </Text>
              <Text className="text-gray-600 py-0.5">
                Allergies:{" "}
                {content?.snapshot?.knownAllergies?.length
                  ? content.snapshot.knownAllergies.join(", ")
                  : t("summary.none")}
              </Text>
            </Card>

            <Section title={t("summary.family")} items={content?.familyHistory ?? []} />
            <Section title={t("summary.chronic")} items={content?.chronicConditions ?? []} />
            <Section title={t("summary.past")} items={content?.pastIllnesses ?? []} />

            <SectionTitle>{t("summary.meds")}</SectionTitle>
            <Card>
              {content?.currentMedications?.length ? (
                content.currentMedications.map((m: any, i: number) => (
                  <Text key={i} className="text-gray-800 py-0.5">
                    • {m.name} {m.dose}, {m.frequency} ({m.prescribedBy})
                  </Text>
                ))
              ) : (
                <Empty text={t("summary.none")} />
              )}
            </Card>

            <SectionTitle>{t("summary.labs")}</SectionTitle>
            <Card>
              {content?.recentLabResults?.length ? (
                content.recentLabResults.map((l: any, i: number) => (
                  <Text key={i} className="text-gray-800 py-0.5">
                    • {l.test}: {l.value} ({l.flag}) — {l.date}
                  </Text>
                ))
              ) : (
                <Empty text={t("summary.none")} />
              )}
            </Card>

            <SectionTitle>{t("summary.reason")}</SectionTitle>
            <Card>
              <Text className="text-gray-800">{content?.reasonForVisit ?? t("summary.none")}</Text>
            </Card>

            <Text
              onPress={() => setShowBrief((v) => !v)}
              className="text-primary font-semibold mt-5 mb-2"
            >
              {showBrief ? "▾ " : "▸ "}
              {t("summary.fullBrief")}
            </Text>
            {showBrief ? (
              <Card>
                <Text className="text-gray-700 text-xs" style={{ fontFamily: "monospace" as any }}>
                  {content?.markdown ?? s.contentMarkdown ?? ""}
                </Text>
              </Card>
            ) : null}

            <Text className="text-gray-400 text-xs mt-4">
              {t("summary.model", { model: s.modelUsed ?? "—" })}
            </Text>
          </>
        )}

        {appt ? (
          <>
            <SectionTitle>{t("rx.title")}</SectionTitle>
            {data?.prescription ? (
              <Card>
                <Text className="text-gray-800 font-semibold mb-1">
                  {data.prescription.diagnosisNotes || "—"}
                </Text>
                {((data.prescription.items as any[]) ?? []).map((it, i) => (
                  <Text key={i} className="text-gray-700 py-0.5">
                    • {it.drug} {it.dose}, {it.frequency}
                  </Text>
                ))}
                <Text className="text-gray-400 text-xs mt-2">{t("rx.alreadyExists")}</Text>
              </Card>
            ) : (
              <PrescriptionForm appointmentId={String(id)} />
            )}
          </>
        ) : null}
      </Container>
    </ScrollView>
  );
}
