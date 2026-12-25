import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { Link } from "expo-router";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../src/lib/auth";
import { Container, PasswordField } from "../../src/components/ui";

// Module-scope so its component identity is stable across renders
// (a component defined inside Register would remount on every keystroke
// and steal focus after the first character).
function AuthField(props: TextInputProps) {
  return (
    <TextInput
      className="border border-gray-300 rounded-xl px-4 py-4 mb-3 text-base"
      placeholderTextColor="#9CA3AF"
      {...props}
    />
  );
}

export default function Register() {
  const { register } = useAuth();
  const { t } = useTranslation();
  const [role, setRole] = useState<"patient" | "doctor">("patient");
  const [f, setF] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      if (role === "patient") {
        await register({
          role: "patient",
          name: f.name ?? "",
          email: (f.email ?? "").trim(),
          phone: f.phone ?? "",
          password: f.password ?? "",
          age: f.age ? Number(f.age) : undefined,
        });
      } else {
        await register({
          role: "doctor",
          name: f.name ?? "",
          email: (f.email ?? "").trim(),
          phone: f.phone ?? "",
          password: f.password ?? "",
          specialty: f.specialty ?? "",
          hospital: f.hospital ?? "",
          city: f.city ?? "",
          state: f.state ?? "",
          area: f.area ?? "",
          consultationFee: f.fee ? Number(f.fee) : 0,
          bio: f.bio?.trim() ? f.bio.trim() : undefined,
        });
      }
    } catch (e: any) {
      setError(e?.message ?? t("auth.registerFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingVertical: 64 }}>
      <Container>
        <Text className="text-2xl font-bold text-primary mb-6 pr-24">{t("auth.createAccount")}</Text>

        <View className="flex-row mb-5 rounded-xl bg-card p-1">
          {(["patient", "doctor"] as const).map((r) => (
            <Pressable
              key={r}
              onPress={() => setRole(r)}
              className={`flex-1 py-3 rounded-lg ${role === r ? "bg-primary" : ""}`}
            >
              <Text
                className={`text-center font-semibold ${
                  role === r ? "text-white" : "text-gray-600"
                }`}
              >
                {t(`roles.${r}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        <AuthField placeholder={t("auth.fullName")} value={f.name ?? ""} onChangeText={set("name")} />
        <AuthField
          placeholder={t("common.email")}
          value={f.email ?? ""}
          onChangeText={set("email")}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <AuthField
          placeholder={t("auth.phone")}
          value={f.phone ?? ""}
          onChangeText={set("phone")}
          keyboardType="phone-pad"
        />
        <PasswordField
          placeholder={t("auth.passwordHint")}
          value={f.password ?? ""}
          onChangeText={set("password")}
        />

        {role === "patient" ? (
          <AuthField
            placeholder={t("auth.age")}
            value={f.age ?? ""}
            onChangeText={set("age")}
            keyboardType="number-pad"
          />
        ) : (
          <>
            <AuthField placeholder={t("auth.specialty")} value={f.specialty ?? ""} onChangeText={set("specialty")} />
            <AuthField placeholder={t("auth.hospital")} value={f.hospital ?? ""} onChangeText={set("hospital")} />
            <AuthField placeholder={t("auth.city")} value={f.city ?? ""} onChangeText={set("city")} />
            <AuthField placeholder={t("auth.state")} value={f.state ?? ""} onChangeText={set("state")} />
            <AuthField placeholder={t("auth.area")} value={f.area ?? ""} onChangeText={set("area")} />
            <AuthField
              placeholder={t("auth.fee")}
              value={f.fee ?? ""}
              onChangeText={set("fee")}
              keyboardType="number-pad"
            />
            <AuthField
              placeholder={t("auth.bio")}
              value={f.bio ?? ""}
              onChangeText={set("bio")}
              multiline
              style={{ minHeight: 80, textAlignVertical: "top" }}
            />
          </>
        )}

        {error ? <Text className="text-danger mb-3">{error}</Text> : null}

        <Pressable
          onPress={onSubmit}
          disabled={busy}
          className="bg-primary rounded-xl py-4 items-center mt-2"
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-base">{t("auth.signup")}</Text>
          )}
        </Pressable>

        <Link href="/(auth)/login" className="mt-6 text-center text-primary font-semibold">
          {t("auth.toLogin")}
        </Link>
      </Container>
    </ScrollView>
  );
}
