import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import type { PatientProfileInput } from "@meditrack/shared";
import { Button, Container, Field } from "../../src/components/ui";
import { useUpdateProfile, useVault } from "../../src/lib/queries";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"];

export default function EditProfile() {
  const router = useRouter();
  const { t } = useTranslation();
  const { data: vault } = useVault();
  const update = useUpdateProfile();

  const initial = useMemo(
    () => ({
      age: vault?.age != null ? String(vault.age) : "",
      bloodGroup: vault?.bloodGroup ?? "unknown",
      allergies: (vault?.allergies ?? []).join(", "),
      family: ((vault?.familyHistory ?? []) as { condition: string; relation: string }[])
        .map((f) => `${f.condition}, ${f.relation}`)
        .join("\n"),
      chronic: ((vault?.chronicConditions ?? []) as { name: string; since?: string; controlled?: boolean }[])
        .map((c) => [c.name, c.since ?? "", c.controlled == null ? "" : c.controlled ? "y" : "n"].join(", "))
        .join("\n"),
    }),
    [vault]
  );

  const [age, setAge] = useState(initial.age);
  const [bloodGroup, setBloodGroup] = useState(initial.bloodGroup);
  const [allergies, setAllergies] = useState(initial.allergies);
  const [family, setFamily] = useState(initial.family);
  const [chronic, setChronic] = useState(initial.chronic);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    const payload: PatientProfileInput = {
      age: age.trim() ? Number(age) : null,
      bloodGroup: bloodGroup as PatientProfileInput["bloodGroup"],
      allergies: allergies.split(",").map((s: string) => s.trim()).filter(Boolean),
      familyHistory: family
        .split("\n")
        .map((line) => line.split(",").map((s: string) => s.trim()))
        .filter((p) => p[0])
        .map((p) => ({ condition: p[0], relation: p[1] || "family" })),
      chronicConditions: chronic
        .split("\n")
        .map((line) => line.split(",").map((s: string) => s.trim()))
        .filter((p) => p[0])
        .map((p) => ({
          name: p[0],
          since: p[1] || undefined,
          controlled: p[2] ? p[2].toLowerCase().startsWith("y") : undefined,
        })),
    };
    try {
      await update.mutateAsync(payload);
      router.back();
    } catch (e: any) {
      setError(e?.message ?? t("editProfile.saveFailed"));
    }
  }

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 20 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary mb-4 pr-24">{t("editProfile.title")}</Text>

        <Field label={t("auth.age")} value={age} onChangeText={setAge} keyboardType="number-pad" placeholder="e.g. 54" />

        <Text className="text-xs font-semibold text-gray-500 mb-1">{t("editProfile.bloodGroup")}</Text>
        <View className="flex-row flex-wrap mb-3">
          {BLOOD_GROUPS.map((bg) => (
            <View key={bg} className="mr-1 mb-1">
              <Text
                onPress={() => setBloodGroup(bg)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold overflow-hidden ${
                  bloodGroup === bg ? "bg-primary text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                {bg === "unknown" ? t("editProfile.unknown") : bg}
              </Text>
            </View>
          ))}
        </View>

        <Field
          label={t("editProfile.allergiesLabel")}
          value={allergies}
          onChangeText={setAllergies}
          placeholder="penicillin, sulfa drugs"
        />

        <Field
          label={t("editProfile.familyLabel")}
          value={family}
          onChangeText={setFamily}
          multiline
          numberOfLines={4}
          placeholder={"type 2 diabetes, father\nhypertension, mother"}
          style={{ minHeight: 90, textAlignVertical: "top" }}
        />

        <Field
          label={t("editProfile.chronicLabel")}
          value={chronic}
          onChangeText={setChronic}
          multiline
          numberOfLines={4}
          placeholder={"hypertension, 2019, y\ntype 2 diabetes, 2021, n"}
          style={{ minHeight: 90, textAlignVertical: "top" }}
        />

        {error ? <Text className="text-danger mb-3">{error}</Text> : null}

        <View className="gap-2 mt-2">
          <Button title={t("common.save")} onPress={save} busy={update.isPending} />
          <Button title={t("common.cancel")} onPress={() => router.back()} variant="outline" />
        </View>
      </Container>
    </ScrollView>
  );
}
