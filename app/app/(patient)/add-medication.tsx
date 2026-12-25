import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Container, Field } from "../../src/components/ui";
import { useAddMedication } from "../../src/lib/queries";

const today = () => new Date().toISOString().slice(0, 10);

export default function AddMedication() {
  const router = useRouter();
  const { t } = useTranslation();
  const add = useAddMedication();
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [startDate, setStartDate] = useState(today());
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    if (name.trim().length < 2 || !dosage.trim() || !frequency.trim()) {
      setError(t("addMed.required"));
      return;
    }
    try {
      await add.mutateAsync({
        name: name.trim(),
        dosage: dosage.trim(),
        frequency: frequency.trim(),
        startDate,
        isActive: true,
      });
      router.back();
    } catch (e: any) {
      setError(e?.message ?? t("editProfile.saveFailed"));
    }
  }

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 20 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary mb-4 pr-24">{t("addMed.title")}</Text>
        <Field label={t("addMed.name")} value={name} onChangeText={setName} placeholder="Amlodipine" />
        <Field label={t("addMed.dosage")} value={dosage} onChangeText={setDosage} placeholder="5mg" />
        <Field
          label={t("addMed.frequency")}
          value={frequency}
          onChangeText={setFrequency}
          placeholder="OD / BD / 1-0-1"
        />
        <Field label={t("addMed.startDate")} value={startDate} onChangeText={setStartDate} />
        {error ? <Text className="text-danger mb-3">{error}</Text> : null}
        <View className="gap-2 mt-2">
          <Button title={t("common.add")} onPress={save} busy={add.isPending} />
          <Button title={t("common.cancel")} onPress={() => router.back()} variant="outline" />
        </View>
      </Container>
    </ScrollView>
  );
}
