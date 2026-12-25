import { Alert, Linking, Pressable, Text, View } from "react-native";
import { Link, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Screen, LogoutButton } from "../../src/components/Screen";
import { Card, Chip, Empty, KeyValue, SectionTitle } from "../../src/components/ui";
import { API_URL } from "../../src/lib/config";
import { useDeleteMedication, useDeleteRecord, useVault } from "../../src/lib/queries";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function Vault() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: vault, isLoading, error, refetch, isRefetching } = useVault();
  const delMed = useDeleteMedication();
  const delRec = useDeleteRecord();

  if (isLoading) {
    return (
      <Screen title={t("vault.title")}>
        <Text className="text-gray-400 mt-4">{t("common.loading")}</Text>
      </Screen>
    );
  }
  if (error || !vault) {
    return (
      <Screen title={t("vault.title")} onRefresh={refetch} refreshing={isRefetching}>
        <Card>
          <Text className="text-danger">{t("vault.loadError")}</Text>
          <Text className="text-gray-500 mt-1">{t("vault.loadHint")}</Text>
        </Card>
      </Screen>
    );
  }

  const family = (vault.familyHistory ?? []) as { condition: string; relation: string }[];
  const chronic = (vault.chronicConditions ?? []) as { name: string; since?: string; controlled?: boolean }[];
  const meds = vault.medications ?? [];
  const records = vault.medicalRecords ?? [];
  const na = t("common.notRecorded");

  return (
    <Screen
      title={t("vault.title")}
      subtitle={t("vault.subtitle")}
      onRefresh={refetch}
      refreshing={isRefetching}
    >
      <Pressable onPress={() => router.push("/(patient)/find-doctor")} className="mt-2">
        <View className="rounded-2xl bg-primary p-4">
          <Text className="text-white font-bold text-base">{t("findDoctor.entryTitle")}</Text>
          <Text className="text-primary-light mt-1">{t("findDoctor.entrySubtitle")}</Text>
        </View>
      </Pressable>

      <SectionTitle
        action={
          <Link href="/(patient)/edit-profile" className="text-primary font-semibold text-sm">
            {t("common.edit")}
          </Link>
        }
      >
        {t("vault.snapshot")}
      </SectionTitle>
      <Card>
        <KeyValue k={t("vault.patientId")} v={vault.code || "—"} />
        <KeyValue k={t("vault.name")} v={vault.user?.name ?? "—"} />
        <KeyValue k={t("vault.ageLabel")} v={vault.age != null ? String(vault.age) : na} />
        <KeyValue
          k={t("vault.bloodGroup")}
          v={vault.bloodGroup && vault.bloodGroup !== "unknown" ? vault.bloodGroup : na}
        />
      </Card>

      <SectionTitle>{t("vault.allergies")}</SectionTitle>
      <Card>
        {vault.allergies?.length ? (
          <View className="flex-row flex-wrap">
            {vault.allergies.map((a: string) => (
              <Chip key={a} label={a} tone="danger" />
            ))}
          </View>
        ) : (
          <Empty text={t("common.noneRecorded")} />
        )}
      </Card>

      <SectionTitle>{t("vault.chronic")}</SectionTitle>
      <Card>
        {chronic.length ? (
          chronic.map((c, i) => (
            <View key={i} className="flex-row items-center justify-between py-1.5">
              <Text className="text-gray-900 font-medium">{c.name}</Text>
              <Text className="text-gray-500 text-xs">
                {c.since ? t("vault.since", { value: c.since }) : ""}
                {c.controlled != null
                  ? `  · ${c.controlled ? t("vault.controlled") : t("vault.notControlled")}`
                  : ""}
              </Text>
            </View>
          ))
        ) : (
          <Empty text={t("common.noneRecorded")} />
        )}
      </Card>

      <SectionTitle>{t("vault.family")}</SectionTitle>
      <Card>
        {family.length ? (
          family.map((fh, i) => (
            <View key={i} className="flex-row justify-between py-1.5">
              <Text className="text-gray-900 font-medium">{fh.condition}</Text>
              <Text className="text-gray-500">{fh.relation}</Text>
            </View>
          ))
        ) : (
          <Empty text={t("common.noneRecorded")} />
        )}
      </Card>

      <SectionTitle
        action={
          <Link href="/(patient)/add-medication" className="text-primary font-semibold text-sm">
            + {t("common.add")}
          </Link>
        }
      >
        {t("vault.meds")}
      </SectionTitle>
      {meds.length ? (
        meds.map((m: any) => (
          <Card key={m.id} className="mb-2">
            <View className="flex-row justify-between">
              <Text className="text-gray-900 font-bold">{m.name}</Text>
              <Text className={`text-xs font-semibold ${m.isActive ? "text-primary" : "text-gray-400"}`}>
                {m.isActive ? t("vault.active") : t("vault.past")}
              </Text>
            </View>
            <Text className="text-gray-600 mt-0.5">
              {m.dosage} · {m.frequency}
            </Text>
            <Text className="text-gray-400 text-xs mt-0.5">
              {t("vault.fromDate", { date: fmtDate(m.startDate) })}
              {m.prescribedByDoctor?.user?.name
                ? ` · ${t("vault.byDoctor", { name: m.prescribedByDoctor.user.name })}`
                : ""}
            </Text>
            <Pressable
              onPress={() =>
                Alert.alert(t("vault.removeMedTitle"), m.name, [
                  { text: t("common.cancel"), style: "cancel" },
                  { text: t("common.remove"), style: "destructive", onPress: () => delMed.mutate(m.id) },
                ])
              }
            >
              <Text className="text-danger text-xs font-semibold mt-2">{t("common.remove")}</Text>
            </Pressable>
          </Card>
        ))
      ) : (
        <Card>
          <Empty text={t("vault.noMeds")} />
        </Card>
      )}

      <SectionTitle
        action={
          <Link href="/(patient)/add-record" className="text-primary font-semibold text-sm">
            + {t("common.add")}
          </Link>
        }
      >
        {t("vault.records")}
      </SectionTitle>
      {records.length ? (
        records.map((r: any) => (
          <Card key={r.id} className="mb-2">
            <View className="flex-row justify-between">
              <Text className="text-primary text-xs font-bold">{t(`recordType.${r.type}`)}</Text>
              <Text className="text-gray-400 text-xs">{fmtDate(r.recordDate)}</Text>
            </View>
            <Text className="text-gray-900 font-medium mt-0.5">{r.title}</Text>
            {r.details && Object.keys(r.details).length ? (
              <Text className="text-gray-500 text-xs mt-1">
                {Object.entries(r.details)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join("  ·  ")}
              </Text>
            ) : null}
            {r.fileUrl ? (
              <Pressable
                onPress={() =>
                  Linking.openURL(r.fileUrl.startsWith("http") ? r.fileUrl : `${API_URL}${r.fileUrl}`)
                }
              >
                <Text className="text-primary text-xs font-semibold mt-2">{t("vault.openAttachment")}</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() =>
                Alert.alert(t("vault.deleteRecordTitle"), r.title, [
                  { text: t("common.cancel"), style: "cancel" },
                  { text: t("common.delete"), style: "destructive", onPress: () => delRec.mutate(r.id) },
                ])
              }
            >
              <Text className="text-danger text-xs font-semibold mt-2">{t("common.delete")}</Text>
            </Pressable>
          </Card>
        ))
      ) : (
        <Card>
          <Empty text={t("vault.noRecords")} />
        </Card>
      )}

      <LogoutButton />
    </Screen>
  );
}
