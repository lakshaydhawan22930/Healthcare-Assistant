import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import type { UpdateDoctorProfileInput } from "@meditrack/shared";
import { Button, Container, Field } from "../../src/components/ui";
import { useDoctorProfile, useUpdateDoctorProfile } from "../../src/lib/queries";

export default function DoctorEditProfile() {
  const router = useRouter();
  const { t } = useTranslation();
  const { data: doc } = useDoctorProfile();
  const update = useUpdateDoctorProfile();

  const [f, setF] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!doc) return;
    setF({
      name: doc.user?.name ?? "",
      phone: doc.user?.phone ?? "",
      specialty: doc.specialty ?? "",
      hospital: doc.hospital ?? "",
      city: doc.city ?? "",
      state: doc.state ?? "",
      area: doc.area ?? "",
      fee: String(doc.consultationFee ?? 0),
      bio: doc.bio ?? "",
    });
  }, [doc]);

  async function save() {
    setError(null);
    const payload: UpdateDoctorProfileInput = {
      name: f.name?.trim(),
      phone: f.phone?.trim(),
      specialty: f.specialty?.trim(),
      hospital: f.hospital?.trim(),
      city: f.city?.trim(),
      state: f.state?.trim(),
      area: f.area?.trim(),
      consultationFee: f.fee ? Number(f.fee) : 0,
      bio: f.bio?.trim() ?? "",
    };
    try {
      await update.mutateAsync(payload);
      router.back();
    } catch (e: any) {
      setError(e?.message ?? t("doctorProfile.saveFailed"));
    }
  }

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 20 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary mb-4 pr-24">
          {t("doctorProfile.editTitle")}
        </Text>

        <Field label={t("doctorProfile.name")} value={f.name ?? ""} onChangeText={set("name")} />
        <Field label={t("doctorProfile.phone")} value={f.phone ?? ""} onChangeText={set("phone")} keyboardType="phone-pad" />
        <Field label={t("doctorProfile.specialty")} value={f.specialty ?? ""} onChangeText={set("specialty")} />
        <Field label={t("doctorProfile.hospital")} value={f.hospital ?? ""} onChangeText={set("hospital")} />
        <Field label={t("doctorProfile.city")} value={f.city ?? ""} onChangeText={set("city")} />
        <Field label={t("doctorProfile.state")} value={f.state ?? ""} onChangeText={set("state")} />
        <Field label={t("doctorProfile.area")} value={f.area ?? ""} onChangeText={set("area")} />
        <Field label={t("doctorProfile.fee")} value={f.fee ?? ""} onChangeText={set("fee")} keyboardType="number-pad" />
        <Field
          label={t("doctorProfile.bio")}
          value={f.bio ?? ""}
          onChangeText={set("bio")}
          multiline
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
