import { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";

/** Centered, max-width column so wide (web) viewports don't stretch content. */
export function Container({ children }: { children: React.ReactNode }) {
  return <View className="w-full max-w-[640px] self-center px-5">{children}</View>;
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View className={`rounded-2xl bg-card p-4 ${className}`}>{children}</View>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <View className="flex-row items-center justify-between mb-2 mt-6">
      <Text className="text-base font-bold text-gray-800">{children}</Text>
      {action}
    </View>
  );
}

export function Chip({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "danger" | "primary";
}) {
  const styles = {
    neutral: "bg-gray-200",
    danger: "bg-red-100",
    primary: "bg-primary-light",
  }[tone];
  const text = {
    neutral: "text-gray-700",
    danger: "text-danger",
    primary: "text-primary-dark",
  }[tone];
  return (
    <View className={`rounded-full px-3 py-1 mr-2 mb-2 ${styles}`}>
      <Text className={`text-xs font-semibold ${text}`}>{label}</Text>
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = "primary",
  busy,
  disabled,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "danger";
  busy?: boolean;
  disabled?: boolean;
}) {
  const base = "rounded-xl py-3.5 px-5 items-center";
  const cls =
    variant === "primary"
      ? `${base} bg-primary`
      : variant === "danger"
        ? `${base} bg-white border border-danger`
        : `${base} bg-white border border-primary`;
  const txt =
    variant === "primary" ? "text-white" : variant === "danger" ? "text-danger" : "text-primary";
  return (
    <Pressable
      onPress={onPress}
      disabled={busy || disabled}
      className={`${cls} ${busy || disabled ? "opacity-50" : ""}`}
    >
      {busy ? (
        <ActivityIndicator color={variant === "primary" ? "#fff" : "#0D6E6E"} />
      ) : (
        <Text className={`font-bold ${txt}`}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & TextInputProps) {
  return (
    <View className="mb-3">
      <Text className="text-xs font-semibold text-gray-500 mb-1">{label}</Text>
      <TextInput
        className="border border-gray-300 rounded-xl px-4 py-3 text-base bg-white"
        placeholderTextColor="#9CA3AF"
        {...props}
      />
    </View>
  );
}

/** Password input with a show/hide eye toggle. Use everywhere a password is entered. */
export function PasswordField({
  label,
  ...props
}: { label?: string } & Omit<TextInputProps, "secureTextEntry">) {
  const [hidden, setHidden] = useState(true);
  return (
    <View className="mb-3">
      {label ? (
        <Text className="text-xs font-semibold text-gray-500 mb-1">{label}</Text>
      ) : null}
      <View className="relative">
        <TextInput
          {...props}
          secureTextEntry={hidden}
          placeholderTextColor="#9CA3AF"
          className="border border-gray-300 rounded-xl px-4 py-4 pr-12 text-base bg-white"
        />
        <Pressable
          onPress={() => setHidden((h) => !h)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={hidden ? "Show password" : "Hide password"}
          className="absolute right-0 top-0 bottom-0 px-3 justify-center"
        >
          <Text style={{ fontSize: 18 }}>{hidden ? "👁" : "🙈"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function KeyValue({ k, v }: { k: string; v: string }) {
  return (
    <View className="flex-row justify-between py-1.5">
      <Text className="text-gray-500">{k}</Text>
      <Text className="text-gray-900 font-medium">{v}</Text>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return <Text className="text-gray-400 text-sm py-2">{text}</Text>;
}
