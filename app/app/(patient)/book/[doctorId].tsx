import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Card, Container, Empty } from "../../../src/components/ui";
import { useBookAppointment, useDoctor, useDoctorSlots } from "../../../src/lib/queries";

type Slot = { start: string; end: string };

const dayKey = (iso: string) => iso.slice(0, 10);

export default function BookAppointment() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ doctorId: string; symptom?: string; specialties?: string }>();
  const doctorId = String(params.doctorId);

  const { data: doctor } = useDoctor(doctorId);
  const { data: slots, isLoading } = useDoctorSlots(doctorId);
  const book = useBookAppointment();

  const [reason, setReason] = useState(params.symptom ? String(params.symptom) : "");
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [pickedSlot, setPickedSlot] = useState<Slot | null>(null);
  const [done, setDone] = useState<{ when: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, Slot[]>();
    (slots ?? []).forEach((s) => {
      const k = dayKey(s.start);
      map.set(k, [...(map.get(k) ?? []), s]);
    });
    return map;
  }, [slots]);
  const days = [...byDay.keys()];
  const activeDay = pickedDay ?? days[0] ?? null;

  const dayLabel = (k: string) =>
    new Date(k + "T00:00:00").toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  const timeLabel = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  async function confirm() {
    if (!pickedSlot) return;
    setError(null);
    try {
      await book.mutateAsync({
        doctorId: Number(doctorId),
        slotStart: pickedSlot.start,
        slotEnd: pickedSlot.end,
        symptomText: reason.trim() || "Not specified",
        suggestedSpecialties: params.specialties ? String(params.specialties).split(",").filter(Boolean) : [],
      });
      setDone({
        when: new Date(pickedSlot.start).toLocaleString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    } catch (e: any) {
      setError(e?.message ?? t("book.failed"));
    }
  }

  if (done) {
    return (
      <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 40 }}>
        <Container>
          <Text className="text-3xl mb-3">✅</Text>
          <Text className="text-2xl font-bold text-primary mb-2">{t("book.booked")}</Text>
          <Text className="text-gray-600 mb-6">
            {t("book.bookedBody", { name: doctor?.name ?? "", when: done.when })}
          </Text>
          <Button title={t("book.viewHistory")} onPress={() => router.replace("/(patient)/history")} />
        </Container>
      </ScrollView>
    );
  }

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 20 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary pr-24">{t("book.title")}</Text>
        {doctor ? (
          <Text className="text-gray-500 mt-1">
            {t("book.with", { name: doctor.name })} · {doctor.specialty} · ₹{doctor.consultationFee}
          </Text>
        ) : null}

        <Text className="text-xs font-semibold text-gray-500 mt-6 mb-2">{t("book.pickDay")}</Text>
        {isLoading ? (
          <Empty text="…" />
        ) : days.length === 0 ? (
          <Card>
            <Empty text={t("book.noSlots")} />
          </Card>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
              {days.map((k) => (
                <Pressable
                  key={k}
                  onPress={() => {
                    setPickedDay(k);
                    setPickedSlot(null);
                  }}
                  className={`rounded-xl px-3 py-2 mr-2 ${activeDay === k ? "bg-primary" : "bg-gray-100"}`}
                >
                  <Text className={`text-xs font-semibold ${activeDay === k ? "text-white" : "text-gray-700"}`}>
                    {dayLabel(k)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text className="text-xs font-semibold text-gray-500 mb-2">{t("book.pickTime")}</Text>
            <View className="flex-row flex-wrap">
              {(byDay.get(activeDay ?? "") ?? []).map((s) => (
                <Pressable
                  key={s.start}
                  onPress={() => setPickedSlot(s)}
                  className={`rounded-lg px-3 py-2 mr-2 mb-2 border ${
                    pickedSlot?.start === s.start ? "bg-primary border-primary" : "bg-white border-gray-300"
                  }`}
                >
                  <Text className={`text-xs font-semibold ${pickedSlot?.start === s.start ? "text-white" : "text-gray-700"}`}>
                    {timeLabel(s.start)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text className="text-xs font-semibold text-gray-500 mt-5 mb-1">{t("book.reason")}</Text>
            <Text className="text-gray-400 text-xs mb-1">{t("book.reasonHint")}</Text>
            <TextInput
              className="border border-gray-300 rounded-xl px-4 py-3 text-base bg-white"
              value={reason}
              onChangeText={setReason}
              multiline
              style={{ minHeight: 80, textAlignVertical: "top" }}
              placeholderTextColor="#9CA3AF"
            />

            {error ? <Text className="text-danger mt-3">{error}</Text> : null}

            <View className="mt-4">
              <Button
                title={book.isPending ? t("book.booking") : t("book.confirm")}
                onPress={confirm}
                busy={book.isPending}
                disabled={!pickedSlot}
              />
            </View>
          </>
        )}
      </Container>
    </ScrollView>
  );
}
