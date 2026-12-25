import { useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import * as DocumentPicker from "expo-document-picker";
import type { MedicalRecordType } from "@meditrack/shared";
import { Button, Container, Field } from "../../src/components/ui";
import { useAuth } from "../../src/lib/auth";
import { useAddRecord } from "../../src/lib/queries";

const TYPES: MedicalRecordType[] = [
  "lab_report",
  "past_illness",
  "surgery",
  "hospitalization",
  "vaccination",
];

const today = () => new Date().toISOString().slice(0, 10);

export default function AddRecord() {
  const router = useRouter();
  const { t } = useTranslation();
  const { api } = useAuth();
  const add = useAddRecord();

  const [type, setType] = useState<MedicalRecordType>("lab_report");
  const [title, setTitle] = useState("");
  const [recordDate, setRecordDate] = useState(today());
  const [note, setNote] = useState("");
  const [file, setFile] = useState<{ name: string; part: any } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pickFile() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/*"],
      copyToCacheDirectory: true,
    });
    if (res.canceled) return;
    const asset = res.assets[0];
    const part =
      Platform.OS === "web" && (asset as any).file
        ? (asset as any).file
        : { uri: asset.uri, name: asset.name, type: asset.mimeType ?? "application/octet-stream" };
    setFile({ name: asset.name, part });
  }

  async function save() {
    setError(null);
    if (title.trim().length < 2) {
      setError(t("addRecord.titleRequired"));
      return;
    }
    try {
      let fileUrl: string | undefined;
      if (file) {
        setUploading(true);
        const up = await api.uploadFile(file.part);
        fileUrl = up.url;
        setUploading(false);
      }
      await add.mutateAsync({
        type,
        title: title.trim(),
        recordDate,
        details: note.trim() ? { note: note.trim() } : {},
        fileUrl,
      });
      router.back();
    } catch (e: any) {
      setUploading(false);
      setError(e?.message ?? t("editProfile.saveFailed"));
    }
  }

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 20 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary mb-4 pr-24">{t("addRecord.title")}</Text>

        <Text className="text-xs font-semibold text-gray-500 mb-1">{t("addRecord.type")}</Text>
        <View className="flex-row flex-wrap mb-3">
          {TYPES.map((ty) => (
            <Text
              key={ty}
              onPress={() => setType(ty)}
              className={`rounded-full px-3 py-1.5 mr-1 mb-1 text-xs font-semibold overflow-hidden ${
                type === ty ? "bg-primary text-white" : "bg-gray-200 text-gray-700"
              }`}
            >
              {t(`recordType.${ty}`)}
            </Text>
          ))}
        </View>

        <Field label={t("addRecord.titleField")} value={title} onChangeText={setTitle} placeholder="HbA1c" />
        <Field label={t("addRecord.date")} value={recordDate} onChangeText={setRecordDate} />
        <Field
          label={t("addRecord.note")}
          value={note}
          onChangeText={setNote}
          placeholder="value 7.8%, flagged high"
          multiline
          style={{ minHeight: 70, textAlignVertical: "top" }}
        />

        <Pressable
          onPress={pickFile}
          className="border border-dashed border-primary rounded-xl py-3 items-center mb-3"
        >
          <Text className="text-primary font-semibold">
            {file ? `📎 ${file.name}` : t("addRecord.attach")}
          </Text>
        </Pressable>

        {error ? <Text className="text-danger mb-3">{error}</Text> : null}

        <View className="gap-2 mt-2">
          <Button
            title={uploading ? t("addRecord.uploading") : t("common.add")}
            onPress={save}
            busy={add.isPending || uploading}
          />
          <Button title={t("common.cancel")} onPress={() => router.back()} variant="outline" />
        </View>
      </Container>
    </ScrollView>
  );
}
