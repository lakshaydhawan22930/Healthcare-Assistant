import { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { Link } from "expo-router";
import { useTranslation } from "react-i18next";
import type { Role } from "@meditrack/shared";
import { useAuth } from "../../src/lib/auth";
import { Container, PasswordField } from "../../src/components/ui";

const ROLES: Role[] = ["patient", "doctor", "admin"];

export default function Login() {
  const { login } = useAuth();
  const { t } = useTranslation();
  const [role, setRole] = useState<Role>("patient");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      await login({ email: email.trim(), password, role });
    } catch (e: any) {
      setError(e?.message ?? t("auth.loginFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 bg-white justify-center">
      <Container>
        <Text className="text-3xl font-bold text-primary mb-1">MediTrack</Text>
        <Text className="text-base text-gray-500 mb-8">{t("auth.tagline")}</Text>

        <View className="flex-row mb-6 rounded-xl bg-card p-1">
          {ROLES.map((r) => (
            <Pressable
              key={r}
              onPress={() => setRole(r)}
              className={`flex-1 py-3 rounded-lg ${role === r ? "bg-primary" : ""}`}
            >
              <Text
                className={`text-center text-sm font-semibold ${
                  role === r ? "text-white" : "text-gray-600"
                }`}
              >
                {t(`roles.${r}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          className="border border-gray-300 rounded-xl px-4 py-4 mb-3 text-base"
          placeholder={t("common.email")}
          placeholderTextColor="#9CA3AF"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <PasswordField
          placeholder={t("common.password")}
          value={password}
          onChangeText={setPassword}
        />

        {error ? <Text className="text-danger mb-3">{error}</Text> : null}

        <Pressable
          onPress={onSubmit}
          disabled={busy}
          className="bg-primary rounded-xl py-4 items-center mt-2"
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-base">{t("auth.login")}</Text>
          )}
        </Pressable>

        <Link href="/(auth)/register" className="mt-6 text-center text-primary font-semibold">
          {t("auth.toRegister")}
        </Link>
      </Container>
    </View>
  );
}
